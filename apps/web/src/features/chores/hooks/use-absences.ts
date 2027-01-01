import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { isNetworkError } from '@/core/http/error-codes';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { discardQueuedEntry, enqueueOfflineAction } from '@/core/offline/offline-client';
import { createQueuedAbsence, isQueuedCreateId } from '@/core/offline/offline-queue';
import { dayKeyOf, endOfDay, instantAtWallTimeOrAfterGap, toDayKey } from '@/core/utils/flat-day';
import { type AbsenceInput, isAbsencePeriodValid } from '@/features/chores/absence';
import { absenceSaveErrorMessage } from '@/features/chores/chore-errors';
import { pendingKeys } from '@/features/chores/pending-keys';
import { useMessage } from '@/shared/i18n/message';
import type { ChorePageContext } from './chore-page-context';
import type { QueueEdit } from './use-chore-create';

/** Absence form fields; they live in the same draft as the chore. */
export function useAbsenceFormState(
	initialMemberId: string,
	zone: string,
	/** The saved absence a form changes. */
	saved?: AbsenceInput,
) {
	const [absenceMemberId, setAbsenceMemberId] = useState(initialMemberId);
	const [absenceStart, setAbsenceStart] = useState(saved ? toDayKey(saved.startDate, zone) : '');
	const [absenceEnd, setAbsenceEnd] = useState(saved ? toDayKey(saved.endDate, zone) : '');
	const [absenceReason, setAbsenceReason] = useState(saved?.reason ?? '');
	const today = dayKeyOf(new Date(), zone);
	return {
		/** An untouched form means today; stored, that day would be a stale draft tomorrow. */
		days:
			absenceStart || absenceEnd
				? { start: absenceStart, end: absenceEnd }
				: { start: today, end: today },
		clear: () => {
			setAbsenceMemberId(initialMemberId);
			setAbsenceStart('');
			setAbsenceEnd('');
			setAbsenceReason('');
		},
		absenceMemberId,
		setAbsenceMemberId,
		absenceStart,
		setAbsenceStart,
		absenceEnd,
		setAbsenceEnd,
		absenceReason,
		setAbsenceReason,
	};
}
export type AbsenceFormState = ReturnType<typeof useAbsenceFormState>;

/** The picked days as the API takes them; null while one is missing. */
function readPeriod(days: { start: string; end: string }, zone: string) {
	if (!days.start || !days.end) return null;
	const [startDay, endDay] = [days.start, days.end].map((day) =>
		/^\d{4}-\d{2}-\d{2}$/.test(day) ? instantAtWallTimeOrAfterGap(day, 0, zone) : null,
	);
	if (!startDay || !endDay || !isAbsencePeriodValid(startDay, endDay, zone)) return 'invalid';
	return { startDate: startDay.toISOString(), endDate: endOfDay(endDay, zone).toISOString() };
}

export function useAbsences(
	ctx: ChorePageContext,
	form: AbsenceFormState,
	queueEdit: QueueEdit,
	askHandover: (absence: AbsenceInput) => boolean,
) {
	const {
		wg,
		identity,
		members,
		encodedShareCode,
		isPending,
		startPending,
		endPending,
		toast,
		absences,
		setActionNotice,
		updateAbsences,
		refreshCount,
		load,
	} = ctx;
	const { absenceMemberId, absenceReason, days } = form;
	const { setQueueEditId, clearEditedQueueItem, editedQueueItemBlock, leaveQueueEdit } = queueEdit;
	const t = useTranslations('chores');
	const tCommon = useTranslations('common');
	const render = useMessage();
	const [absenceError, setAbsenceError] = useState<string | null>(null);
	const [absenceListError, setAbsenceListError] = useState<string | null>(null);
	const absenceCreateRequestRef = useRef<PendingIdempotentRequest | null>(null);

	async function addAbsence(): Promise<void> {
		const period = readPeriod(days, wg.timeZone);
		if (!period) return;
		if (period === 'invalid') {
			setAbsenceError(t('absence.invalidRange'));
			return;
		}
		const { startDate, endDate } = period;
		// The list shows only current and future absences; a past one would seem
		// saved and immediately vanish from view.
		if (new Date(endDate) < new Date()) {
			setAbsenceError(t('absence.endInPast'));
			return;
		}
		const pendingKey = pendingKeys.ABSENCE_ADD;
		if (isPending(pendingKey)) return;
		const block = editedQueueItemBlock('absence.create');
		if (block === 'unclear') {
			setAbsenceError(render({ key: 'offline.state.reviewRequired' }));
			return;
		}
		if (block) {
			setQueueEditId(null);
			form.clear();
			setAbsenceError(null);
			setActionNotice(t('offline.alreadySent'));
			void load(false);
			return;
		}
		startPending(pendingKey);
		setAbsenceError(null);
		setActionNotice(null);
		const fingerprint = JSON.stringify({
			memberId: absenceMemberId,
			startDate,
			endDate,
			reason: absenceReason.trim() || null,
		});
		const idempotencyKey = resolveIdempotencyKey(absenceCreateRequestRef.current, fingerprint);
		if (!idempotencyKey) {
			setAbsenceError(t('absence.keyUnavailable'));
			endPending(pendingKey);
			return;
		}
		absenceCreateRequestRef.current = { fingerprint, key: idempotencyKey };
		try {
			const result = await apiFetch<{ absence: AbsenceInput | null }>(
				`/api/wg/${encodedShareCode}/absences`,
				{
					method: 'POST',
					memberId: identity.memberId,
					headers: { 'Idempotency-Key': idempotencyKey },
					body: JSON.stringify({
						memberId: absenceMemberId,
						startDate,
						endDate,
						reason: absenceReason.trim() || null,
					}),
				},
			);
			if (!result.ok) {
				if (shouldReleaseIdempotencyKey(result.status, result.error)) {
					absenceCreateRequestRef.current = null;
				}
				if (result.status === 0) {
					const queued = createQueuedAbsence({
						wgId: wg.id,
						shareCode: wg.shareCode,
						memberId: identity.memberId,
						idempotencyKey,
						absenceMemberId,
						startDate,
						endDate,
						reason: absenceReason.trim() || null,
					});
					if ((await enqueueOfflineAction(queued)) === 0) {
						setAbsenceError(t('offline.queueBlocked'));
						return;
					}
					absenceCreateRequestRef.current = null;
					if (!(await clearEditedQueueItem(['absence.create']))) {
						setAbsenceError(t('offline.draftCleanupFailed'));
						return;
					}
					refreshCount();
					updateAbsences((current) => [
						{
							id: queued.id,
							memberId: absenceMemberId,
							memberName:
								members.find((member) => member.id === absenceMemberId)?.name ??
								tCommon('unknownPerson'),
							startDate,
							endDate,
							reason: absenceReason.trim() || null,
						},
						...current,
					]);
					form.clear();
					setQueueEditId(null);
					toast.success(t('absence.savedOffline'));
					return;
				}
				setAbsenceError(render(absenceSaveErrorMessage(result.error)));
				return;
			}
			absenceCreateRequestRef.current = null;
			form.clear();
			if (!(await clearEditedQueueItem(['absence.create']))) {
				setAbsenceError(t('offline.onlineDraftCleanupFailed'));
				return;
			}
			setQueueEditId(null);
			// The question that follows says itself that the absence is saved.
			if (!result.data.absence || !askHandover(result.data.absence)) {
				toast.success(t('absence.saved'));
			}
			void load(false);
		} finally {
			endPending(pendingKey);
		}
	}

	/** Writes the changed days and reason of a saved absence; a text when that failed. */
	async function changeAbsence(
		absence: AbsenceInput,
		{ days: changed, absenceReason: reason }: AbsenceFormState,
	): Promise<string | null> {
		const period = readPeriod(changed, wg.timeZone);
		if (!period || period === 'invalid') return t('absence.invalidRange');
		// Coming home early may end it in the past; moved there as a whole it would only vanish.
		const moved = changed.start !== toDayKey(absence.startDate, wg.timeZone);
		if (moved && new Date(period.endDate) < new Date()) return t('absence.endInPast');
		const pendingKey = pendingKeys.absenceChange(absence.id);
		if (isPending(pendingKey)) return null;
		startPending(pendingKey);
		try {
			const next = { ...period, reason: reason.trim() || null };
			const result = await apiFetch<unknown>(
				`/api/wg/${encodedShareCode}/absences/${encodeURIComponent(absence.id)}`,
				{ method: 'PATCH', memberId: identity.memberId, body: JSON.stringify(next) },
			);
			if (!result.ok) {
				if (result.status === 404 && result.error === 'absence_not_found') {
					void load(false);
					return t('absence.gone');
				}
				return render(absenceSaveErrorMessage(result.error));
			}
			updateAbsences((current) =>
				current.map((each) => (each.id === absence.id ? { ...each, ...next } : each)),
			);
			// The question that follows says itself that the absence is saved.
			if (!askHandover({ ...absence, ...next })) toast.success(t('absence.changed'));
			void load(false);
			return null;
		} finally {
			endPending(pendingKey);
		}
	}

	async function removeAbsence(id: string): Promise<void> {
		const pendingKey = pendingKeys.absenceRemove(id);
		if (isPending(pendingKey)) return;
		startPending(pendingKey);
		setAbsenceListError(null);
		try {
			const queued = await discardQueuedEntry(wg.shareCode, id);
			if (queued === 'storage_blocked') {
				setAbsenceListError(t('absence.storageBlocked'));
				return;
			}
			if (queued === 'removed' || isQueuedCreateId(id)) {
				updateAbsences((current) => current.filter((absence) => absence.id !== id));
				refreshCount();
				setAbsenceListError(null);
				setActionNotice(t('absence.queuedRemoved'));
				return;
			}
			const result = await apiFetch<Record<string, never>>(
				`/api/wg/${encodedShareCode}/absences/${encodeURIComponent(id)}`,
				{
					method: 'DELETE',
					memberId: identity.memberId,
				},
			);
			if (!result.ok) {
				if (result.status === 404 && result.error === 'absence_not_found') {
					updateAbsences((current) => current.filter((absence) => absence.id !== id));
					setAbsenceListError(t('absence.gone'));
					void load(false);
					return;
				}
				if (result.status === 403) {
					setAbsenceListError(t('absence.removeForbidden'));
					void load(false);
					return;
				}
				setAbsenceListError(
					t(
						isNetworkError(result.error, result.status)
							? 'absence.removeNetwork'
							: 'absence.removeFailed',
					),
				);
				return;
			}
			const removed = absences.find((absence) => absence.id === id);
			updateAbsences((current) => current.filter((absence) => absence.id !== id));
			toast.success(
				removed ? t('absence.removedNamed', { name: removed.memberName }) : t('absence.removed'),
			);
		} finally {
			endPending(pendingKey);
		}
	}

	return {
		addAbsence,
		changeAbsence,
		removeAbsence,
		absenceError,
		absenceListError,
		clearAbsenceError: () => setAbsenceError(null),
		/** Empties the form. An entry from the queue that was being changed stays as it was. */
		cancelAbsence: () => {
			setAbsenceError(null);
			leaveQueueEdit('absence.create');
			form.clear();
		},
	};
}
