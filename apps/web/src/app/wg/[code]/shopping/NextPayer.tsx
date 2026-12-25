'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useWg } from '@/components/wg/WgContextProvider';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { formatEuroCents } from '@/core/utils/money';
import type { ExpensesResponse } from '@/features/expenses/expense-list-response';
import { furthestBehind } from '@/features/expenses/next-payer';

/** One line on who might pay this time, from the same list the money page reads. */
export function NextPayer() {
	const t = useTranslations('shopping.trip');
	const locale = useLocale();
	const { wg, members, identity } = useWg();
	const { data } = useCachedFetch<ExpensesResponse>(
		`/api/wg/${encodeURIComponent(wg.shareCode)}/expenses`,
		{ memberId: identity.memberId },
	);
	const behind = data && furthestBehind(data.expenses, members, data.payments);
	if (!behind) return null;
	return (
		<p className="text-center text-meta text-pretty text-muted-foreground">
			{t('behind', {
				self: behind.memberId === identity.memberId ? 'yes' : 'no',
				name: behind.name,
				amount: formatEuroCents(behind.cents, 'EUR', { locale }),
			})}
		</p>
	);
}
