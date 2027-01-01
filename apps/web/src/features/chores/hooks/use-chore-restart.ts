import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { apiFetch } from '@/core/infra/api-client';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { choreActionErrorMessage } from '@/features/chores/chore-errors';
import { planRestart } from '@/features/chores/restart-plan';
import { useMessage } from '@/shared/i18n/message';
import type { ChorePageContext } from './chore-page-context';

/** Gives everything overdue new dates, after showing them. */
export function useChoreRestart(ctx: ChorePageContext) {
	const { wg, identity, items, encodedShareCode, load } = ctx;
	const toast = useToast();
	const t = useTranslations('chores.restart');
	const render = useMessage();
	const proposal = planRestart(
		items.filter((chore) => !isQueuedCreateId(chore.id)),
		wg.timeZone,
	);
	// What the sheet shows stays as it was opened; the server skips what changed since.
	const [shown, setShown] = useState<NonNullable<typeof proposal>>([]);
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const busyRef = useRef(false);

	async function confirm(): Promise<void> {
		if (busyRef.current) return;
		busyRef.current = true;
		setBusy(true);
		setError(null);
		const result = await apiFetch<{ moved: string[]; skipped: string[] }>(
			`/api/wg/${encodedShareCode}/chores/restart`,
			{
				method: 'POST',
				memberId: identity.memberId,
				body: JSON.stringify({
					chores: shown.map(({ chore, nextDueAt }) => ({
						id: chore.id,
						expectedNextDueAt: chore.nextDueAt,
						nextDueAt,
					})),
				}),
			},
		);
		if (result.ok) await load(false);
		busyRef.current = false;
		setBusy(false);
		if (!result.ok) {
			setError(render(choreActionErrorMessage({ key: 'chores.errors.restartSubject' }, result)));
			return;
		}
		const { moved, skipped } = result.data;
		if (skipped.length > 0) toast.error(t('skipped', { count: skipped.length }));
		else toast.success(t('done', { count: moved.length }));
		setOpen(false);
	}

	return {
		/** How many chores the offer covers; 0 while there is none. */
		count: proposal?.length ?? 0,
		shown,
		open,
		busy,
		error,
		confirm,
		start() {
			if (!proposal) return;
			setShown(proposal);
			setError(null);
			setOpen(true);
		},
		close() {
			if (!busyRef.current) setOpen(false);
		},
	};
}
