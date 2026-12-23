'use client';

import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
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

/** What the fixed costs come to per month. */
export function RecurringStage({ monthly, loading, failed }: RecurringStageProps) {
	const t = useTranslations('expenses-recurring.page');
	const amounts = monthly.size === 0 ? [['EUR', { totalCents: 0 }] as const] : [...monthly];
	return (
		<div className="flex flex-col items-center pt-4 text-center">
			{!failed && <p className="text-body font-medium">{t('perMonth')}</p>}
			{loading ? (
				<Skeleton aria-hidden className="mt-2 h-14 w-56" />
			) : failed ? null : (
				amounts.map(([currency, { totalCents }]) => (
					<RollingAmount
						key={currency}
						cents={totalCents}
						currency={currency}
						rem={6}
						className="justify-center"
					/>
				))
			)}
		</div>
	);
}
