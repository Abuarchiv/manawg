'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { memberGround } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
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

/** What the fixed costs come to per month, on the colour of the viewer, whose share it names. */
export function RecurringStage({ monthly, loading, failed, children }: RecurringStageProps) {
	const t = useTranslations('expenses-recurring.page');
	const { identity } = useWg();
	const amounts = monthly.size === 0 ? [['EUR', { totalCents: 0 }] as const] : [...monthly];
	if (failed) return null;
	if (loading) return <Skeleton aria-hidden className="h-56 rounded-[2rem]" />;
	return (
		<div
			className="studio flex min-h-56 flex-col rounded-[2rem] p-5 [--ring:#17181a]"
			style={memberGround(identity.name)}
		>
			<p className="text-lg font-semibold">{t('perMonth')}</p>
			{amounts.map(([currency, { totalCents }]) => (
				<RollingAmount key={currency} cents={totalCents} currency={currency} rem={6.5} />
			))}
			{children && <div className="mt-auto pt-4">{children}</div>}
		</div>
	);
}
