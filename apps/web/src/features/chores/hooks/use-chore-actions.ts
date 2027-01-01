import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { apiFetch } from '@/core/infra/api-client';
import { discardQueuedEntry } from '@/core/offline/offline-client';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { getAbsentMemberIds } from '@/features/chores/absence';
import { choreCompletionFeedback } from '@/features/chores/chore-completion';
import { choreActionErrorMessage } from '@/features/chores/chore-errors';
import { chooseNextAvailableMember, predictNextDueAt } from '@/features/chores/chore-fairness';
import { getChoreStatus } from '@/features/chores/chore-status';
import { keptReceipt } from '@/features/chores/chore-undo-receipt';
import { longDay } from '@/features/chores/components/chore-dates';
import type { Chore } from '@/features/chores/components/chore-types';
import { pendingKeys } from '@/features/chores/pending-keys';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import posthog from '@/shared/lib/analytics';
import { haptic } from '@/shared/lib/haptics';
import type { ChorePageContext } from './chore-page-context';
import { useChoreCompletion } from './use-chore-completion';
import { useChoreEdits } from './use-chore-edits';
import { useChoreSkip } from './use-chore-skip';
import { useFinishedChores } from './use-finished-chores';

/** The check draws itself (180 ms) and stands for a moment, then the row says who is next. */
const CONFIRMED_MS = 380;

/** Completing (a late chore after a confirm tap), swap request, taking over and removing a chore. */
export function useChoreActions(ctx: ChorePageContext) {
	const {
		wg,
		identity,
		members,
		activeMembers,
		encodedShareCode,
		toast,
		isPending,
		startPending,
		endPending,
		setActionError,
		setActionNotice,
		items,
		absences,
		updateChores,
		load,
		refreshCount,
	} = ctx;
	const t = useTranslations('chores');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { complete: completeChore, undoAction } = useChoreCompletion(wg, identity);
	const [completeConfirmId, setCompleteConfirmId] = useState<string | null>(null);
	const { finished, settledId, finish, undoStarted, reopen } = useFinishedChores();
	/** What a completion did, for screen readers: the plan shows it in the row. */
	const [announcement, setAnnouncement] = useState('');

	/**
	 * A chore created offline only has a local pseudo id, which the server routes reject with
	 * `id_invalid`. A clear notice replaces the misleading error.
	 */
	function isStillQueued(chore: Chore): boolean {
		if (!isQueuedCreateId(chore.id)) return false;
		setActionError(null);
		setActionNotice(t('actions.stillQueued'));
		return true;
	}

	function markSwapRequested(choreId: string, swapRequested: boolean): void {
		updateChores((current) =>
			current.map((item) => (item.id === choreId ? { ...item, swapRequested } : item)),
		);
	}

	/** A new occurrence (or assignee) settles the open swap request, so the chore can ask again. */
	const clearSwapRequested = (choreId: string): void => markSwapRequested(choreId, false);

	const { handleSkip } = useChoreSkip(ctx, isStillQueued, clearSwapRequested);
	const { handleEdit, handleTakeOver } = useChoreEdits(ctx, isStillQueued, clearSwapRequested);

	/** Puts this version of the chore into the plan, also when a refresh dropped it meanwhile. */
	function put(chore: Chore): void {
		updateChores((current) =>
			current.some((item) => item.id === chore.id)
				? current.map((item) => (item.id === chore.id ? chore : item))
				: [...current, chore],
		);
	}

	/** The chore stays in the plan offline: move it to its next date and assignee locally. */
	function advanceLocally(previousChore: Chore, doneAt = Date.now()): void {
		const localNextDueAt = predictNextDueAt(previousChore, wg.timeZone, new Date(doneAt));
		// Without a valid date there is nothing to move; the row stays as it was.
		if (!localNextDueAt) return;
		const localNextAssignee = chooseNextAvailableMember({
			timeZone: wg.timeZone,
			members: activeMembers,
			currentMemberId: previousChore.assignedMemberId,
			absentMemberIds: getAbsentMemberIds(absences, wg.timeZone, localNextDueAt.getTime()),
			chores: items,
		});
		updateChores((current) => [
			...current.filter((item) => item.id !== previousChore.id),
			{
				...previousChore,
				nextDueAt: localNextDueAt.toISOString(),
				assignedMemberId: localNextAssignee ?? previousChore.assignedMemberId,
				lastCompletedAt: new Date(doneAt).toISOString(),
				lastCompletedByName: identity.name,
				swapRequested: false,
				unsent: true,
			},
		]);
	}

	/**
	 * `leaveSheet` is given when the tap came from the detail sheet: it closes the sheet and learns
	 * whether the chore was done. `doneAt` is an earlier day it was done on.
	 */
	async function handleComplete(
		chore: Chore,
		leaveSheet?: (completed: boolean) => void,
		doneAt?: number,
	): Promise<void> {
		if (isPending(chore.id) || isStillQueued(chore)) return;

		// A late chore asks first (tap → arm, second tap → commit) unless the detail sheet already
		// showed what is being completed; every other one completes at once and offers an undo.
		if (
			!leaveSheet &&
			getChoreStatus(chore.nextDueAt, wg.timeZone).action === 'catchUp' &&
			completeConfirmId !== chore.id
		) {
			setActionError(null);
			setCompleteConfirmId(chore.id);
			return;
		}

		startPending(chore.id);
		setActionError(null);
		setActionNotice(null);
		const previousChore = items.find((item) => item.id === chore.id) ?? chore;
		// Nothing in the plan was ever done on this device's list: this is the first completion.
		const isFirstCompletion = items.every((item) => !item.lastCompletedAt);

		const outcome = await completeChore(chore, doneAt);
		if (outcome.kind === 'completed') {
			// Only the answer of the server lets the row say "done".
			setCompleteConfirmId(null);
			startPending(pendingKeys.completed(chore.id));
			haptic('medium');
			await new Promise((resolve) => setTimeout(resolve, CONFIRMED_MS));
			endPending(pendingKeys.completed(chore.id));
		}
		switch (outcome.kind) {
			case 'completed':
				if (isFirstCompletion) posthog.capture('first_chore_completed');
				if (outcome.next) {
					put({
						...chore,
						...outcome.next,
						lastCompletedAt: new Date(doneAt ?? Date.now()).toISOString(),
						lastCompletedByName: identity.name,
						// Completing it closes the request; the next round can ask again.
						swapRequested: false,
					});
				} else {
					// The next date is unknown until the reload below brings it.
					updateChores((current) => current.filter((item) => item.id !== chore.id));
				}
				break;
			case 'queued':
				advanceLocally(previousChore, doneAt);
				refreshCount();
				break;
			case 'not_found':
				updateChores((current) => current.filter((item) => item.id !== chore.id));
				break;
			// Everything else leaves the chore where it is; the feedback below says why.
		}

		const feedback = choreCompletionFeedback(
			outcome,
			chore,
			(id) => {
				if (id === identity.memberId) return { name: identity.name, isSelf: true };
				const name = members.find((member) => member.id === id)?.name;
				return name === undefined ? undefined : { name, isSelf: false };
			},
			wg.timeZone,
			locale,
		);
		const message = render(feedback.message);
		if (outcome.kind === 'completed' || outcome.kind === 'queued') {
			const undo = undoAction(outcome, chore, () => {
				reopen(chore.id);
				// Emptied, so doing it a second time is announced again.
				setAnnouncement('');
				put(previousChore);
				refreshCount();
				void load(false);
			});
			finish({
				before: previousChore,
				undo:
					undo &&
					(() => {
						undoStarted(chore.id);
						undo.onAction();
					}),
			});
			setAnnouncement(message);
		} else if (feedback.tone === 'notice') setActionNotice(message);
		else setActionError(message);
		// While the dialog stays open its alert already shows the error; a toast would duplicate it.
		const toastText = feedback.toast ? render(feedback.toast) : null;
		if (feedback.done && toastText && toastText !== message) toast.error(toastText);
		if (feedback.done) setCompleteConfirmId(null);
		if (feedback.reload) void load(false);
		leaveSheet?.(outcome.kind === 'completed' || outcome.kind === 'queued');
		endPending(chore.id);
	}

	/** Takes the last completion back, long after its row stopped offering that. */
	function handleUndo(chore: Chore): void {
		const receipt = keptReceipt({ shareCode: wg.shareCode, memberId: identity.memberId }, chore);
		const pendingKey = pendingKeys.undo(chore.id);
		if (!receipt || isPending(pendingKey)) return;
		startPending(pendingKey);
		const onKeyboard = document.activeElement?.matches(':focus-visible');
		undoAction(
			{ kind: 'completed', next: null, receipt },
			chore,
			() => {
				reopen(chore.id);
				put({ ...chore, ...receipt.previous });
				void load(false);
				if (!onKeyboard) return;
				// The button that had the focus is gone; the chore stands in its row again.
				requestAnimationFrame(() =>
					document.querySelector<HTMLElement>(`#chore-${CSS.escape(chore.id)} button`)?.focus(),
				);
			},
			() => endPending(pendingKey),
		)?.onAction();
	}

	/** Cancel also clears the error, which would otherwise linger as a page banner after the dialog closes. */
	function cancelComplete(): void {
		setActionError(null);
		setCompleteConfirmId(null);
	}

	async function handleSwapRequest(chore: Chore): Promise<void> {
		const pendingKey = pendingKeys.swap(chore.id);
		if (isPending(pendingKey) || chore.swapRequested || isStillQueued(chore)) return;

		startPending(pendingKey);
		setActionError(null);
		setActionNotice(null);

		const result = await apiFetch<{ duplicate?: boolean }>(
			`/api/wg/${encodedShareCode}/announcements`,
			{
				method: 'POST',
				memberId: identity.memberId,
				body: JSON.stringify({
					kind: 'request',
					source: 'chore_swap',
					choreId: chore.id,
					content: t('actions.swapPost', {
						name: identity.name,
						title: chore.title,
						date: longDay(chore.nextDueAt, locale, wg.timeZone),
					}),
				}),
			},
		);

		if (!result.ok) {
			setActionError(
				render(choreActionErrorMessage({ key: 'chores.errors.swapPostSubject' }, result)),
			);
		} else {
			markSwapRequested(chore.id, true);
			// The server answers with the existing post instead of creating a second one.
			toast.success(t(result.data.duplicate ? 'actions.swapDuplicate' : 'actions.swapPosted'));
		}

		endPending(pendingKey);
	}

	async function handleRemove(id: string): Promise<void> {
		if (isPending(id)) return;
		startPending(id);
		try {
			setActionError(null);
			setActionNotice(null);
			const queued = await discardQueuedEntry(wg.shareCode, id);
			if (queued === 'storage_blocked') {
				setActionError(t('actions.storageBlocked'));
				return;
			}
			if (queued === 'removed' || isQueuedCreateId(id)) {
				updateChores((current) => current.filter((item) => item.id !== id));
				refreshCount();
				setActionNotice(t('actions.queuedRemoved'));
				return;
			}

			const result = await apiFetch<Record<string, never>>(
				`/api/wg/${encodedShareCode}/chores/${encodeURIComponent(id)}`,
				{
					method: 'DELETE',
					memberId: identity.memberId,
				},
			);

			if (!result.ok) {
				const msg =
					result.status === 403 && result.error === 'admin_required'
						? t('actions.adminRequired')
						: result.status === 404 && result.error === 'chore_not_found'
							? t('completion.notFound')
							: render(choreActionErrorMessage({ key: 'chores.errors.removeSubject' }, result));
				setActionError(msg);
				if (result.status === 404 && result.error === 'chore_not_found') {
					updateChores((current) => current.filter((item) => item.id !== id));
					void load(false);
				}
			} else {
				const removedTitle = items.find((item) => item.id === id)?.title;
				updateChores((current) => current.filter((item) => item.id !== id));
				toast.success(
					removedTitle ? t('actions.removedNamed', { title: removedTitle }) : t('actions.removed'),
				);
				void load(false);
			}
		} finally {
			endPending(id);
		}
	}

	return {
		finished,
		settledId,
		announcement,
		completeConfirmId,
		cancelComplete,
		handleComplete,
		handleUndo,
		handleSkip,
		handleSwapRequest,
		handleTakeOver,
		handleEdit,
		handleRemove,
	};
}
