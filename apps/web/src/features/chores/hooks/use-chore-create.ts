import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type PendingIdempotentRequest, resolveIdempotencyKey } from '@/core/http/idempotency-key';
import {
	buildDraftKey,
	isEmptyModuleDraft,
	readDraft,
	removeDraft,
	writeDraft,
} from '@/core/offline/drafts';
import { queueEditBlock, removeQueuedAction } from '@/core/offline/offline-client';
import type { OfflineActionType } from '@/core/offline/offline-queue';
import { dayKeyOf } from '@/core/utils/flat-day';
import { getAbsentMemberIds } from '@/features/chores/absence';
import { dueAtForDay, formDueAt } from '@/features/chores/chore-due-date';
import { choreCreateErrorMessage } from '@/features/chores/chore-errors';
import { buildChoreFairness } from '@/features/chores/chore-fairness';
import { CHORE_TITLE_MAX } from '@/features/chores/chore-limits';
import type { RecurrenceType } from '@/features/chores/components/chore-types';
import { pendingKeys } from '@/features/chores/pending-keys';
import { useMessage } from '@/shared/i18n/message';
import { HANDED_PARAM, takeHanded } from '@/shared/lib/handed-prefill';
import { useNewParam } from '@/shared/lib/use-new-param';
import type { ChorePageContext } from './chore-page-context';
import { createChore } from './create-chore';
import type { AbsenceFormState } from './use-absences';
import { useChoreDraftSync, useChoreFormFields } from './use-chore-draft';

export type ChoreSuggestion = {
	title: string;
	intervalDays: number;
	recurrenceType: RecurrenceType;
};

/** The offline queue entry the draft is currently editing. */
export interface QueueEdit {
	setQueueEditId: (id: string | null) => void;
	clearEditedQueueItem: (expectedTypes?: OfflineActionType[]) => Promise<boolean>;
	editedQueueItemBlock: (type: OfflineActionType) => ReturnType<typeof queueEditBlock>;
	/** Stops changing the entry of this type; it stays in the queue as it was. */
	leaveQueueEdit: (type: OfflineActionType) => void;
}

/** Creating a chore: form, localStorage draft (with the absence fields), suggestions and saving. */
export function useChoreCreate(
	ctx: ChorePageContext,
	absenceForm: AbsenceFormState,
	prefillTitle: string | null,
	/** The plan is loaded and no chore in it was ever done: the next one is due today. */
	neverDone: boolean,
) {
	const {
		wg,
		identity,
		activeMembers,
		items,
		absences,
		isPending,
		startPending,
		endPending,
		setActionError,
		setActionNotice,
		toast,
		load,
	} = ctx;
	const t = useTranslations('chores');
	const render = useMessage();
	const fields = useChoreFormFields();
	const {
		newTitle,
		setNewTitle,
		newInterval,
		setNewInterval,
		newRecurrenceType,
		setNewRecurrenceType,
		newScheduleMode,
		setNewScheduleMode,
		newNotes,
		setNewNotes,
		newEffort,
		setNewEffort,
		newAssigned,
		setNewAssigned,
		newFirstDue,
		setNewFirstDue,
		assigneeTouchedRef,
		resetFields,
	} = fields;
	// The stored field stays empty until someone picks a day, so the draft does not pin "today".
	const firstDue = newFirstDue || (neverDone ? dayKeyOf(new Date(), wg.timeZone) : '');
	const values = { ...fields.values, dueDay: firstDue };
	const [showForm, setShowForm] = useState(false);
	const [pendingSuggestion, setPendingSuggestion] = useState<ChoreSuggestion | null>(null);
	const [confirmSuggestion, setConfirmSuggestion] = useState(false);
	const [queueEditId, setQueueEditId] = useState<string | null>(null);
	const draftKey = buildDraftKey(wg.shareCode, identity.memberId, 'chore');
	const appliedPrefillRef = useRef<string | null>(null);
	const titleInputRef = useRef<HTMLTextAreaElement>(null);
	const choreCreateRequestRef = useRef<PendingIdempotentRequest | null>(null);
	const draftHydrated = useChoreDraftSync({
		draftKey,
		memberId: identity.memberId,
		zone: wg.timeZone,
		fields,
		absenceForm,
		queueEditId,
		setQueueEditId,
		setShowForm,
	});

	// An older error (completing, swapping …) does not belong in a freshly opened form.
	useEffect(() => {
		if (showForm) setActionError(null);
	}, [setActionError, showForm]);

	const applyChoreSuggestion = useCallback(
		(suggestion: ChoreSuggestion): void => {
			assigneeTouchedRef.current = false;
			writeDraft(draftKey, {
				title: suggestion.title,
				intervalDays: suggestion.intervalDays,
				recurrenceType: suggestion.recurrenceType,
				scheduleMode: 'floating',
				notes: '',
				effort: 1,
				assignedMemberId: '',
			});
			setNewTitle(suggestion.title);
			setNewInterval(suggestion.intervalDays);
			setNewRecurrenceType(suggestion.recurrenceType);
			setNewScheduleMode('floating');
			setNewNotes('');
			setNewEffort(1);
			setNewAssigned('');
			setNewFirstDue('');
			setQueueEditId(null);
			setPendingSuggestion(null);
			setShowForm(true);
		},
		[
			assigneeTouchedRef,
			draftKey,
			setNewAssigned,
			setNewEffort,
			setNewInterval,
			setNewNotes,
			setNewRecurrenceType,
			setNewScheduleMode,
			setNewTitle,
			setNewFirstDue,
		],
	);

	const suggestChore = useCallback(
		(suggestion: ChoreSuggestion): void => {
			const draft = readDraft<Record<string, unknown>>(draftKey);
			if (draft && !isEmptyModuleDraft('chore', draft, identity.memberId)) {
				assigneeTouchedRef.current = true;
				setPendingSuggestion(suggestion);
				setShowForm(true);
			} else {
				applyChoreSuggestion(suggestion);
			}
		},
		[applyChoreSuggestion, assigneeTouchedRef, draftKey, identity.memberId],
	);

	const suggestTitle = useCallback(
		(title: string): void =>
			suggestChore({
				title: title.slice(0, CHORE_TITLE_MAX),
				intervalDays: 7,
				recurrenceType: 'days',
			}),
		[suggestChore],
	);

	useEffect(() => {
		if (!prefillTitle || appliedPrefillRef.current === prefillTitle) return;
		appliedPrefillRef.current = prefillTitle;
		// The parameter is consumed; otherwise a reload triggers the same draft conflict again.
		const url = new URL(window.location.href);
		url.searchParams.delete('title');
		window.history.replaceState(window.history.state, '', url);
		suggestTitle(prefillTitle);
	}, [prefillTitle, suggestTitle]);
	useNewParam(() => {
		const handed = takeHanded('chore');
		if (handed) suggestTitle(handed.title);
	}, HANDED_PARAM);

	async function clearEditedQueueItem(
		expectedTypes?: readonly OfflineActionType[],
	): Promise<boolean> {
		if (!queueEditId) return true;
		if (!(await removeQueuedAction(queueEditId, expectedTypes))) return false;
		setQueueEditId(null);
		return true;
	}

	function editsQueued(type: OfflineActionType): boolean {
		return readDraft<{ queueEditType?: string }>(draftKey)?.queueEditType === type;
	}

	/** The edited queue entry may have been synced meanwhile; a new create would duplicate it. */
	function editedQueueItemBlock(type: OfflineActionType): ReturnType<typeof queueEditBlock> {
		return queueEditId !== null && editsQueued(type) ? queueEditBlock(queueEditId) : null;
	}

	function leaveQueueEdit(type: OfflineActionType): void {
		if (editsQueued(type)) setQueueEditId(null);
	}

	/** After a save (or a queue entry that was already sent): close the empty form, drop the draft. */
	function closeSavedForm(): void {
		assigneeTouchedRef.current = false;
		setShowForm(false);
		removeDraft(draftKey);
	}

	async function add(): Promise<void> {
		const title = newTitle.trim();
		if (title.length === 0) return;
		const pendingKey = pendingKeys.CHORE_ADD;
		if (isPending(pendingKey)) return;
		const block = editedQueueItemBlock('chore.create');
		if (block === 'unclear') {
			setActionError(render({ key: 'offline.state.reviewRequired' }));
			return;
		}
		if (block) {
			setQueueEditId(null);
			resetFields();
			closeSavedForm();
			setActionError(null);
			setActionNotice(t('offline.alreadySent'));
			void load(false);
			return;
		}
		let firstDueAt: string | undefined;
		if (firstDue) {
			const picked = dueAtForDay(firstDue, wg.timeZone);
			if (!picked || firstDue < dayKeyOf(new Date(), wg.timeZone)) {
				setActionError(t('create.firstDueInPast'));
				return;
			}
			firstDueAt = picked;
		}
		startPending(pendingKey);
		setActionError(null);
		setActionNotice(null);
		const fingerprint = JSON.stringify({
			title,
			intervalDays: newInterval,
			recurrenceType: newRecurrenceType,
			scheduleMode: newScheduleMode,
			notes: newNotes.trim(),
			effort: newEffort,
			assignedMemberId: newAssigned || null,
			nextDueAt: firstDueAt,
		});
		const idempotencyKey = resolveIdempotencyKey(choreCreateRequestRef.current, fingerprint);
		if (!idempotencyKey) {
			setActionError(t('create.keyUnavailable'));
			endPending(pendingKey);
			return;
		}
		choreCreateRequestRef.current = { fingerprint, key: idempotencyKey };

		try {
			const result = await createChore(
				ctx,
				{
					title,
					intervalDays: newInterval,
					recurrenceType: newRecurrenceType,
					scheduleMode: newScheduleMode,
					effort: newEffort,
					notes: newNotes.trim(),
					assignedMemberId: newAssigned || null,
					...(firstDueAt && { nextDueAt: firstDueAt }),
				},
				idempotencyKey,
			);

			if (result.kind === 'failed' || result.kind === 'queueBlocked') {
				if (result.release) choreCreateRequestRef.current = null;
				setActionError(
					result.kind === 'failed'
						? render(choreCreateErrorMessage(result.error))
						: t('offline.queueBlocked'),
				);
				return;
			}

			const queued = result.kind === 'queued';
			choreCreateRequestRef.current = null;
			resetFields();
			setNewFirstDue('');
			if (!(await clearEditedQueueItem(['chore.create']))) {
				setActionError(
					t(queued ? 'offline.draftCleanupFailed' : 'offline.onlineDraftCleanupFailed'),
				);
				return;
			}
			closeSavedForm();
			if (result.kind === 'queued') {
				setActionNotice(t('offline.saved'));
				return;
			}
			void load(false);
			if (result.warning) {
				setActionNotice(
					t(
						result.warning === 'notification_delivery_failed'
							? 'create.deliveryFailed'
							: 'create.deliveryUnknown',
					),
				);
			} else toast.success(t('create.saved'));
		} finally {
			endPending(pendingKey);
		}
	}

	/** Who is away on the day the new chore falls due, and who has the least to do of the others. */
	const awayIds = getAbsentMemberIds(
		absences,
		wg.timeZone,
		formDueAt(values, wg.timeZone).getTime(),
	);
	const { suggestedAssignee } = buildChoreFairness({
		members: activeMembers,
		chores: items,
		absentMemberIds: awayIds,
		timeZone: wg.timeZone,
	});
	const suggestedId = suggestedAssignee?.id ?? '';
	// The suggestion follows the day until the member picks someone (or nobody). A restored choice
	// survives close and keep.
	// biome-ignore lint/correctness/useExhaustiveDependencies: the touched flag is a ref read when the effect runs; setNewAssigned is stable.
	useEffect(() => {
		if (!showForm || !draftHydrated || pendingSuggestion || assigneeTouchedRef.current) return;
		setNewAssigned(suggestedId);
	}, [draftHydrated, suggestedId, newAssigned, pendingSuggestion, showForm]);

	return {
		showForm,
		setShowForm,
		pendingSuggestion,
		confirmSuggestion,
		setConfirmSuggestion,
		values,
		changeFields: fields.changeFields,
		titleInputRef,
		awayIds,
		suggestedAssignee,
		applyChoreSuggestion,
		add,
		queueEdit: {
			setQueueEditId,
			clearEditedQueueItem,
			editedQueueItemBlock,
			leaveQueueEdit,
		} satisfies QueueEdit,
	};
}
