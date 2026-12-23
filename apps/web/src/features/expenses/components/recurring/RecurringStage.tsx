'use client';

import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { Stage } from '@/components/wg/Stage';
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

/**
 * Top of the fixed costs page: what they cost per month. Low, so that the
 * last line below the usual handful of entries is not under the tab bar.
 */
export function RecurringStage({ monthly, loading, failed }: RecurringStageProps) {
	const t = useTranslations('expenses-recurring.page');
	const amounts = monthly.size === 0 ? [['EUR', { totalCents: 0 }] as const] : [...monthly];
	return (
		<Stage className="min-h-21">
			{!failed && <p className="relative text-body font-semibold">{t('perMonth')}</p>}
			{loading ? (
				<Skeleton aria-hidden className="mt-2 h-14 w-56 bg-foreground/10" />
			) : failed ? null : (
				amounts.map(([currency, { totalCents }]) => (
					<RollingAmount
						key={currency}
						cents={totalCents}
						currency={currency}
						rem={3.25}
						className="relative w-[calc(100%-64px)]"
					/>
				))
			)}
		</Stage>
	);
}
