import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { choreActionErrorMessage } from '@/features/chores/chore-errors';
import { submitChoreSkip } from '@/features/chores/chore-skip';
import type { Chore } from '@/features/chores/components/chore-types';
import { pendingKeys } from '@/features/chores/pending-keys';
import { useMessage } from '@/shared/i18n/message';
import type { ChorePageContext } from './chore-page-context';

/**
 * Skipping the current round of a chore: it moves on and rotates like a completion, without
 * crediting anyone. `isStillQueued` and `clearSwapRequested` are the plan actions' shared helpers.
 */
export function useChoreSkip(
	ctx: ChorePageContext,
	isStillQueued: (chore: Chore) => boolean,
	clearSwapRequested: (choreId: string) => void,
) {
	const {
		wg,
		identity,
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
	const render = useMessage();
	const keysRef = useRef(new Map<string, string>());

	async function handleSkip(chore: Chore): Promise<void> {
		const pendingKey = pendingKeys.skip(chore.id);
		if (isPending(pendingKey) || isStillQueued(chore)) return;
		startPending(pendingKey);
		setActionError(null);
		setActionNotice(null);
		try {
			const outcome = await submitChoreSkip(
				{ shareCode: wg.shareCode, memberId: identity.memberId, keys: keysRef.current },
				chore,
			);
			switch (outcome.kind) {
				case 'skipped': {
					const next = outcome.next;
					if (next) {
						updateChores((current) =>
							current.map((item) => (item.id === chore.id ? { ...item, ...next } : item)),
						);
					}
					clearSwapRequested(chore.id);
					toast.success(t('actions.skipped', { title: chore.title }));
					void load(false);
					break;
				}
				case 'not_found':
					updateChores((current) => current.filter((item) => item.id !== chore.id));
					setActionError(t('completion.notFound'));
					void load(false);
					break;
				case 'occurrence_changed':
					setActionError(t('completion.occurrenceChanged'));
					void load(false);
					break;
				case 'key_unavailable':
					setActionError(t('create.keyUnavailable'));
					break;
				case 'failed':
					setActionError(
						render(choreActionErrorMessage({ key: 'chores.errors.skipSubject' }, outcome)),
					);
					break;
			}
		} finally {
			endPending(pendingKey);
		}
	}

	return { handleSkip };
}
