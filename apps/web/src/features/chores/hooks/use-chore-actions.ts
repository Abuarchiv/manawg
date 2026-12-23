import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { apiFetch } from '@/core/infra/api-client';
import { discardQueuedEntry } from '@/core/offline/offline-client';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { getAbsentMemberIds } from '@/features/chores/absence';
import { choreCompletionFeedback } from '@/features/chores/chore-completion';
import type { ChoreEditChanges, ChoreEditResult } from '@/features/chores/chore-edit';
import { choreActionErrorMessage, choreEditErrorMessage } from '@/features/chores/chore-errors';
import { chooseNextAvailableMember, predictNextDueAt } from '@/features/chores/chore-fairness';
import { getChoreStatus } from '@/features/chores/chore-status';
import type { Chore } from '@/features/chores/components/chore-types';
import { pendingKeys } from '@/features/chores/pending-keys';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import posthog from '@/shared/lib/analytics';
import type { ChorePageContext } from './chore-page-context';
import { useChoreCompletion } from './use-chore-completion';
import { useChoreSkip } from './use-chore-skip';

/** The check draws itself (180 ms), the row folds away (260 ms), then the plan moves the chore on. */
const LEAVE_MS = 460;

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
	// Chores whose swap request is already on the noticeboard; a second tap would post a duplicate.
	const [swapRequestedIds, setSwapRequestedIds] = useState<ReadonlySet<string>>(new Set());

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

	/** A new occurrence (or assignee) settles the open swap request, so the chore can ask again. */
	function clearSwapRequested(choreId: string): void {
		setSwapRequestedIds((current) => {
			if (!current.has(choreId)) return current;
			const rest = new Set(current);
			rest.delete(choreId);
			return rest;
		});
	}

	const { handleSkip } = useChoreSkip(ctx, isStillQueued, clearSwapRequested);

	/** Puts this version of the chore into the plan, also when a refresh dropped it meanwhile. */
	function put(chore: Chore): void {
		updateChores((current) =>
			current.some((item) => item.id === chore.id)
				? current.map((item) => (item.id === chore.id ? chore : item))
				: [...current, chore],
		);
	}

	/** The chore stays in the plan offline: move it to its next date and assignee locally. */
	function advanceLocally(previousChore: Chore): void {
		const localNextDueAt = predictNextDueAt(previousChore);
		// Without a valid date there is nothing to move; the row stays as it was.
		if (!localNextDueAt) return;
		const localNextAssignee = chooseNextAvailableMember({
			members: activeMembers,
			currentMemberId: previousChore.assignedMemberId,
			absentMemberIds: getAbsentMemberIds(absences, localNextDueAt.getTime()),
			chores: items,
		});
		updateChores((current) => [
			...current.filter((item) => item.id !== previousChore.id),
			{
				...previousChore,
				nextDueAt: localNextDueAt.toISOString(),
				assignedMemberId: localNextAssignee ?? previousChore.assignedMemberId,
			},
		]);
	}

	/**
	 * `leaveSheet` is given when the tap came from the detail sheet: it closes the sheet before the
	 * plan moves the chore, and learns whether the chore leaves its place.
	 */
	async function handleComplete(
		chore: Chore,
		leaveSheet?: (completed: boolean) => void,
	): Promise<void> {
		if (isPending(chore.id) || isStillQueued(chore)) return;

		// A late chore asks first (tap → arm, second tap → commit) unless the detail sheet already
		// showed what is being completed; every other one completes at once and offers an undo.
		if (
			!leaveSheet &&
			getChoreStatus(chore.nextDueAt).action === 'catchUp' &&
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

		const outcome = await completeChore(chore);
		if (outcome.kind === 'completed') {
			// Only the answer of the server lets the row say "done".
			setCompleteConfirmId(null);
			startPending(pendingKeys.completed(chore.id));
			await new Promise((resolve) => setTimeout(resolve, LEAVE_MS));
			endPending(pendingKeys.completed(chore.id));
		}
		leaveSheet?.(outcome.kind === 'completed' || outcome.kind === 'queued');
		switch (outcome.kind) {
			case 'completed':
				if (isFirstCompletion) posthog.capture('first_chore_completed');
				// Completing a chore closes the swap request; a new one is possible for the next occurrence.
				clearSwapRequested(chore.id);
				if (outcome.next) {
					put({
						...chore,
						...outcome.next,
						lastCompletedAt: new Date().toISOString(),
						lastCompletedByName: identity.name,
					});
				} else {
					// The next date is unknown until the reload below brings it.
					updateChores((current) => current.filter((item) => item.id !== chore.id));
				}
				break;
			case 'queued':
				advanceLocally(previousChore);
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
			locale,
		);
		const message = render(feedback.message);
		const undo = undoAction(outcome, chore, () => {
			put(previousChore);
			refreshCount();
			void load(false);
		});
		if (feedback.tone === 'success') toast.success(message, undo && { action: undo });
		else if (undo) toast.info(message, { action: undo });
		else if (feedback.tone === 'notice') setActionNotice(message);
		else setActionError(message);
		// While the dialog stays open its alert already shows the error; a toast would duplicate it.
		const toastText = feedback.toast ? render(feedback.toast) : null;
		if (feedback.done && toastText && toastText !== message) toast.error(toastText);
		if (feedback.done) setCompleteConfirmId(null);
		if (feedback.reload) void load(false);
		endPending(chore.id);
	}

	/** Cancel also clears the error, which would otherwise linger as a page banner after the dialog closes. */
	function cancelComplete(): void {
		setActionError(null);
		setCompleteConfirmId(null);
	}

	async function handleSwapRequest(chore: Chore): Promise<void> {
		const pendingKey = pendingKeys.swap(chore.id);
		if (isPending(pendingKey) || swapRequestedIds.has(chore.id) || isStillQueued(chore)) return;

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
					content: t('actions.swapPost', { name: identity.name, title: chore.title }),
				}),
			},
		);

		if (!result.ok) {
			setActionError(
				render(choreActionErrorMessage({ key: 'chores.errors.swapPostSubject' }, result)),
			);
		} else {
			setSwapRequestedIds((current) => new Set(current).add(chore.id));
			// The server answers with the existing post instead of creating a second one.
			toast.success(t(result.data.duplicate ? 'actions.swapDuplicate' : 'actions.swapPosted'));
		}

		endPending(pendingKey);
	}

	async function handleTakeOver(chore: Chore): Promise<void> {
		await patchChore(
			chore,
			{ assignedMemberId: identity.memberId },
			pendingKeys.take(chore.id),
			(result) => choreActionErrorMessage({ key: 'chores.errors.takeOverSubject' }, result),
			t('actions.takenOver'),
			chore.updatedAt,
		);
	}

	/** Saves the edit form; the result tells the drawer to close, rebase onto the reload or stay. */
	async function handleEdit(chore: Chore, changes: ChoreEditChanges): Promise<ChoreEditResult> {
		const assigneeName =
			changes.assignedMemberId === undefined
				? null
				: changes.assignedMemberId === null
					? t('shared.nobody')
					: changes.assignedMemberId === identity.memberId
						? t('shared.you')
						: (members.find((member) => member.id === changes.assignedMemberId)?.name ?? null);
		return patchChore(
			chore,
			changes,
			pendingKeys.edit(chore.id),
			(result) => choreEditErrorMessage(result.error),
			assigneeName && Object.keys(changes).length === 1
				? t('actions.assignedNotice', { assignee: assigneeName })
				: t('actions.changesSaved'),
			chore.updatedAt,
		);
	}

	async function patchChore(
		chore: Chore,
		changes: ChoreEditChanges,
		pendingKey: string,
		errorMessage: (result: { error: string; status: number }) => Message,
		notice: string,
		expectedUpdatedAt?: string,
	): Promise<ChoreEditResult> {
		if (isPending(pendingKey) || isStillQueued(chore)) return 'failed';
		startPending(pendingKey);
		setActionError(null);
		setActionNotice(null);

		const result = await apiFetch<{ chore: Chore }>(
			`/api/wg/${encodedShareCode}/chores/${encodeURIComponent(chore.id)}`,
			{
				method: 'PATCH',
				memberId: identity.memberId,
				body: JSON.stringify(expectedUpdatedAt ? { ...changes, expectedUpdatedAt } : changes),
			},
		);

		try {
			if (!result.ok) {
				if (result.status === 404 && result.error === 'chore_not_found') {
					updateChores((current) => current.filter((item) => item.id !== chore.id));
					setActionError(t('completion.notFound'));
					void load(false);
					return 'saved';
				}
				setActionError(render(errorMessage(result)));
				if (result.status === 409 && result.error === 'chore_changed') {
					void load(false);
					return 'conflict';
				}
				return 'failed';
			}
			const savedVersion = result.data.chore.updatedAt
				? { updatedAt: result.data.chore.updatedAt }
				: {};
			updateChores((current) =>
				current.map((item) =>
					item.id === chore.id ? { ...item, ...changes, ...savedVersion } : item,
				),
			);
			// A new assignee settles the open swap request, so the chore can ask again later.
			if (changes.assignedMemberId !== undefined) {
				clearSwapRequested(chore.id);
			}
			toast.success(notice);
			void load(false);
			return 'saved';
		} finally {
			endPending(pendingKey);
		}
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
		completeConfirmId,
		cancelComplete,
		handleComplete,
		handleSkip,
		handleSwapRequest,
		swapRequestedIds,
		handleTakeOver,
		handleEdit,
		handleRemove,
	};
}
