'use client';

import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { Stage } from '@/components/wg/Stage';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { RecurringExpense } from '@/features/expenses/expense-types';

interface MonthlyCosts {
	totalCents: number;
	mineCents: number;
}

interface RecurringStageProps {
	monthly: ReadonlyMap<string, MonthlyCosts>;
	/** The entry that is booked next; its photo stands on the stage. */
	next: RecurringExpense | undefined;
	loading: boolean;
	/** Nothing could be loaded: the page says so below and the amount stays open. */
	failed: boolean;
}

/**
 * Top of the fixed costs page: what they cost per month and what is booked next. As high as the
 * stage of the money page, so the tabs below stay in place when switching between the two.
 */
export function RecurringStage({ monthly, next, loading, failed }: RecurringStageProps) {
	const t = useTranslations('expenses-recurring.page');
	const amounts = monthly.size === 0 ? [['EUR', { totalCents: 0 }] as const] : [...monthly];
	return (
		<Stage className="min-h-28 pt-3">
			{next && (
				// Another entry comes next: its photo pushes in from the side.
				<span
					key={next.id}
					aria-hidden
					className="absolute -right-12 -bottom-13 duration-500 ease-[cubic-bezier(0.25,1.35,0.5,1)] animate-in fade-in-0 slide-in-from-right-16"
				>
					<ThingPhoto
						thing={expensePicture(next.description, next.category)}
						box={184}
						className="thing-shadow"
					/>
				</span>
			)}
			<p className="relative text-lg font-semibold">{t('perMonth')}</p>
			{loading ? (
				<Skeleton aria-hidden className="mt-2 h-14 w-56 bg-foreground/10" />
			) : failed ? (
				<p aria-hidden className="text-5xl font-extrabold">
					–
				</p>
			) : (
				amounts.map(([currency, { totalCents }]) => (
					<RollingAmount
						key={currency}
						cents={totalCents}
						currency={currency}
						rem={4}
						className="relative w-[calc(100%-64px)]"
					/>
				))
			)}
		</Stage>
	);
}
