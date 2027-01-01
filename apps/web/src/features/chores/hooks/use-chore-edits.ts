import { useTranslations } from 'next-intl';
import { apiFetch } from '@/core/infra/api-client';
import type { ChoreEditChanges, ChoreEditResult } from '@/features/chores/chore-edit';
import { choreActionErrorMessage, choreEditErrorMessage } from '@/features/chores/chore-errors';
import type { Chore } from '@/features/chores/components/chore-types';
import { pendingKeys } from '@/features/chores/pending-keys';
import { type Message, useMessage } from '@/shared/i18n/message';
import type { ChorePageContext } from './chore-page-context';

/**
 * Taking over and editing a chore. `isStillQueued` and `clearSwapRequested` are the plan actions'
 * shared helpers.
 */
export function useChoreEdits(
	ctx: ChorePageContext,
	isStillQueued: (chore: Chore) => boolean,
	clearSwapRequested: (choreId: string) => void,
) {
	const {
		identity,
		members,
		encodedShareCode,
		toast,
		isPending,
		startPending,
		endPending,
		setActionError,
		setActionNotice,
		updateChores,
		load,
	} = ctx;
	const t = useTranslations('chores');
	const tShell = useTranslations('shell.ui');
	const render = useMessage();

	async function handleTakeOver(chore: Chore): Promise<void> {
		await patchChore(
			chore,
			{ assignedMemberId: identity.memberId },
			pendingKeys.take(chore.id),
			(result) => choreActionErrorMessage({ key: 'chores.errors.takeOverSubject' }, result),
			(saved) =>
				toast.success(t('actions.takenOver', { title: chore.title }), {
					action: {
						label: tShell('undo'),
						onAction: () =>
							void handleEdit(
								saved,
								{ assignedMemberId: chore.assignedMemberId },
								chore.swapRequested,
							),
					},
				}),
		);
	}

	/** Saves the edit form; the result tells the drawer to close, rebase onto the reload or stay. */
	async function handleEdit(
		chore: Chore,
		changes: ChoreEditChanges,
		reopenSwapRequest = false,
	): Promise<ChoreEditResult> {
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
			() =>
				toast.success(
					assigneeName && Object.keys(changes).length === 1
						? t('actions.assignedNotice', { assignee: assigneeName })
						: t('actions.changesSaved'),
				),
			reopenSwapRequest,
		);
	}

	async function patchChore(
		chore: Chore,
		changes: ChoreEditChanges,
		pendingKey: string,
		errorMessage: (result: { error: string; status: number }) => Message,
		announce: (saved: Chore) => void,
		reopenSwapRequest = false,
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
				body: JSON.stringify({
					...changes,
					...(chore.updatedAt ? { expectedUpdatedAt: chore.updatedAt } : {}),
					...(reopenSwapRequest ? { reopenSwapRequest } : {}),
				}),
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
			announce({ ...chore, ...changes, ...savedVersion });
			void load(false);
			return 'saved';
		} finally {
			endPending(pendingKey);
		}
	}

	return { handleEdit, handleTakeOver };
}
