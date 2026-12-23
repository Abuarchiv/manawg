'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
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
	/** The own share and what is booked next. */
	children?: ReactNode;
}

/** What the fixed costs come to per month, with the share of the viewer. */
export function RecurringStage({ monthly, loading, failed, children }: RecurringStageProps) {
	const t = useTranslations('expenses-recurring.page');
	const amounts = monthly.size === 0 ? [['EUR', { totalCents: 0 }] as const] : [...monthly];
	if (failed) return null;
	if (loading) return <Skeleton aria-hidden className="h-34 rounded-3xl" />;
	return (
		<div className="flex min-w-0 flex-col">
			<div>
				<p className="text-body font-medium">{t('perMonth')}</p>
				{amounts.map(([currency, { totalCents }]) => (
					<RollingAmount key={currency} cents={totalCents} currency={currency} rem={3.25} />
				))}
			</div>
			{children && <div className="pt-2">{children}</div>}
		</div>
	);
}
