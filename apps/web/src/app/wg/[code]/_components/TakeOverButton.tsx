'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { useWg } from '@/components/wg/WgContextProvider';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import { refreshCachedFetch } from '@/core/hooks/use-cached-fetch';
import { apiFetch } from '@/core/infra/api-client';
import { choreActionErrorMessage } from '@/features/chores/chore-errors';
import type { Chore } from '@/features/chores/components/chore-types';
import { useMessage } from '@/shared/i18n/message';

/** A little longer than a row takes to fold away. */
const FOLD_MS = 300;

/** Puts a free chore on the member, as the cleaning plan does, with the way back in the toast. */
export function TakeOverButton({ item, title }: { item: TodayImportantItem; title: string }) {
	const { wg, identity } = useWg();
	const toast = useToast();
	const render = useMessage();
	const t = useTranslations('chores');
	const tShell = useTranslations('shell.ui');
	const [busy, setBusy] = useState(false);
	const choreId = item.entityId ?? '';
	const code = encodeURIComponent(wg.shareCode);

	async function assign(
		assignedMemberId: string | null,
		expectedUpdatedAt: string | undefined,
	): Promise<Chore | null> {
		const result = await apiFetch<{ chore: Chore }>(
			`/api/wg/${code}/chores/${encodeURIComponent(choreId)}`,
			{
				method: 'PATCH',
				memberId: identity.memberId,
				body: JSON.stringify({
					assignedMemberId,
					...(expectedUpdatedAt && { expectedUpdatedAt }),
				}),
			},
		);
		if (!result.ok)
			toast.error(
				render(choreActionErrorMessage({ key: 'chores.errors.takeOverSubject' }, result)),
			);
		await refreshCachedFetch(`/api/wg/${code}/dashboard`, { memberId: identity.memberId });
		return result.ok ? result.data.chore : null;
	}

	async function takeOver(): Promise<void> {
		if (busy) return;
		setBusy(true);
		const saved = await assign(identity.memberId, item.expectedUpdatedAt);
		setBusy(false);
		if (!saved) return;
		toast.success(t('actions.takenOver', { title }), {
			action: { label: tShell('undo'), onAction: () => void assign(null, saved.updatedAt) },
		});
		// The row has become the member's own chore; focus follows it to its check.
		// Once the row has folded away.
		setTimeout(() => {
			if (document.activeElement !== document.body) return;
			document.querySelector<HTMLElement>(`[data-complete="${CSS.escape(choreId)}"]`)?.focus();
		}, FOLD_MS);
	}

	return (
		<Button
			variant="secondary"
			size="sm"
			className="shrink-0"
			aria-label={t('row.takeOverAria', { title })}
			// aria-disabled instead of disabled: the button keeps focus while the request runs.
			aria-disabled={busy}
			onClick={() => void takeOver()}
		>
			{busy && <Spinner data-icon="inline-start" aria-hidden />}
			{t('row.takeOver')}
		</Button>
	);
}
