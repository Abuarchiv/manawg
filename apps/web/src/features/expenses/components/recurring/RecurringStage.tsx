'use client';

import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { Stage } from '@/components/wg/Stage';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { fitThing } from '@/shared/things';

const PHOTO_BOX = 168;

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
 * Top of the fixed costs page: what they cost per month and what is booked next. Low, so that the
 * last line below the usual handful of entries is not under the tab bar.
 */
export function RecurringStage({ monthly, next, loading, failed }: RecurringStageProps) {
	const t = useTranslations('expenses-recurring.page');
	const thing = next && expensePicture(next.description, next.category);
	const photo = thing && fitThing(thing, PHOTO_BOX);
	const amounts = monthly.size === 0 ? [['EUR', { totalCents: 0 }] as const] : [...monthly];
	return (
		<Stage className="-mb-5 min-h-25">
			{thing && photo && (
				// Another entry comes next: its photo pushes in from the side.
				<span
					key={next.id}
					aria-hidden
					className="absolute duration-500 ease-[cubic-bezier(0.25,1.35,0.5,1)] animate-in fade-in-0 slide-in-from-right-16"
					style={{
						// Room for the amount: a wide thing runs out on the right. A tall one begins below the header.
						right: Math.min(8, 116 - photo.width),
						bottom: Math.min(-24, 96 - photo.height),
					}}
				>
					<ThingPhoto thing={thing} box={PHOTO_BOX} className="thing-shadow" />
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
