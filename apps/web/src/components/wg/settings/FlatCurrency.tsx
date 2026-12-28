'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { CurrencyRow } from '@/components/wg/CurrencyRow';
import { DetailRow } from '@/components/wg/DetailRow';
import { subjectError } from '@/components/wg/settings/settings-errors';
import { useWg } from '@/components/wg/WgContextProvider';
import { apiFetch } from '@/core/infra/api-client';
import { useMessage } from '@/shared/i18n/message';

/** What new amounts of the flat are in; only the admin changes it. */
export function FlatCurrency() {
	const t = useTranslations('settings.currency');
	const m = useMessage();
	const toast = useToast();
	const router = useRouter();
	const { wg, identity, isAdmin } = useWg();
	/** Shown until the refreshed page brings the saved value. */
	const [picked, setPicked] = useState<string | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new value from the server wins
	useEffect(() => setPicked(null), [wg.currency]);

	async function save(currency: string): Promise<void> {
		setPicked(currency);
		const res = await apiFetch<unknown>(`/api/wg/${encodeURIComponent(wg.shareCode)}`, {
			method: 'PATCH',
			memberId: identity.memberId,
			body: JSON.stringify({ currency }),
		});
		if (res.ok) {
			toast.success(t('saved'));
			router.refresh();
			return;
		}
		setPicked(null);
		toast.error(
			res.status === 403
				? t('adminOnly')
				: m(
						subjectError(
							'settings.currency.errors.subject',
							res.status === 0 ? 'common.errors.network' : 'common.errors.retry',
						),
					),
		);
	}

	const value = picked ?? wg.currency;
	return (
		<div className="flex flex-col">
			{isAdmin ? (
				<CurrencyRow
					id="flat-currency"
					label={t('label')}
					value={value}
					onChange={(currency) => void save(currency)}
				/>
			) : (
				<DetailRow label={t('label')}>{value}</DetailRow>
			)}
			<p className="text-meta text-muted-foreground">{t('note')}</p>
		</div>
	);
}
