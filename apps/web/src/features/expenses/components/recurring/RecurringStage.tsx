'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { formatEuroCents } from '@/core/utils/money';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';

interface MonthlyCosts {
	totalCents: number;
	mineCents: number;
}

interface RecurringStageProps {
	monthly: ReadonlyMap<string, MonthlyCosts>;
	loading: boolean;
	/** Nothing could be loaded: the page says so below. */
	failed: boolean;
}

/** What the fixed costs come to per month, with the share of the viewer. */
export function RecurringStage({ monthly, loading, failed }: RecurringStageProps) {
	const t = useTranslations('expenses-recurring');
	const locale = useLocale();
	const amounts =
		monthly.size === 0 ? [['EUR', { totalCents: 0, mineCents: 0 }] as const] : [...monthly];
	if (failed) return null;
	if (loading) return <Skeleton aria-hidden className="h-34 rounded-3xl" />;
	return (
		<div className="flex min-w-0 flex-col">
			<p className="text-body font-medium">{t('page.perMonth')}</p>
			{amounts.map(([currency, { totalCents, mineCents }]) => (
				<div key={currency}>
					<RollingAmount cents={totalCents} currency={currency} rem={3.25} />
					<p className="text-body text-muted-foreground">
						{t('row.ownShare', {
							amount: formatEuroCents(Math.round(mineCents), currency, { locale }),
						})}
					</p>
				</div>
			))}
		</div>
	);
}
