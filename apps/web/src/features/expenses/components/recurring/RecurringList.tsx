'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { formatEuroCents } from '@/core/utils/money';
import { chartTone } from '@/features/expenses/components/chart-tones';
import { RecurringRow } from '@/features/expenses/components/recurring/RecurringRow';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';

/** More calculations than this below the list would be a wall of text. */
const CALCULATIONS_SHOWN = 2;

interface RecurringListProps {
	/** Booked by the daily run, the next one first. */
	active: RecurringExpense[];
	paused: RecurringExpense[];
	members: MemberOption[];
	memberId: string;
	/** Place of every entry in the order they were created; the colours follow it. */
	toneOrder: ReadonlyMap<string, number>;
	/** Entry with a running request. */
	pendingId: string | null;
	/** Focus target after deleting an entry; rendered even when the list is empty. */
	listRef: Ref<HTMLDivElement>;
	onOpen: (recurringExpense: RecurringExpense) => void;
	onTogglePause: (recurringExpense: RecurringExpense) => void;
}

export function RecurringList({
	active,
	paused,
	members,
	memberId,
	toneOrder,
	pendingId,
	listRef,
	onOpen,
	onTogglePause,
}: RecurringListProps) {
	const t = useTranslations('expenses-recurring.list');
	const tone = (item: RecurringExpense) => chartTone(toneOrder.get(item.id) ?? 0);
	const row = (item: RecurringExpense, mark?: string) => (
		<RecurringRow
			key={item.id}
			recurringExpense={item}
			members={members}
			pending={pendingId === item.id}
			onOpen={onOpen}
			onTogglePause={onTogglePause}
			{...(mark ? { tone: mark } : {})}
		/>
	);
	return (
		<div ref={listRef} tabIndex={-1} className="flex min-w-0 flex-col gap-8 outline-none">
			{active.length + paused.length === 0 && (
				<div className="flex flex-col items-center gap-1 pt-6 text-center">
					<ThingPhoto thing="router" box={168} className="mb-4" />
					<p className="text-xl font-bold text-balance">{t('emptyTitle')}</p>
					<p className="max-w-72 text-body text-pretty text-muted-foreground">{t('emptyHint')}</p>
				</div>
			)}
			{active.length > 0 && (
				<section aria-labelledby="recurring-next" className="flex min-w-0 flex-col gap-3">
					<SectionHead id="recurring-next">{t('next')}</SectionHead>
					{active.length > 1 && (
						<div aria-hidden className="flex h-[7px] gap-[3px]">
							{active.map((item) => (
								<span
									key={item.id}
									// A paused or new entry moves the others over instead of redrawing the bar.
									className={cn(
										'min-w-1.5 basis-0 rounded-full bg-current transition-[flex-grow] duration-300 ease-out',
										tone(item),
									)}
									style={{ flexGrow: item.amountCents / Math.max(1, item.intervalMonths) }}
								/>
							))}
						</div>
					)}
					<ul className="-mx-5 flex flex-col">
						{active.map((item) => row(item, active.length > 1 ? tone(item) : undefined))}
					</ul>
					<MonthlyPart
						items={active.filter((item) => item.intervalMonths > 1)}
						memberId={memberId}
					/>
				</section>
			)}
			{paused.length > 0 && (
				<section aria-labelledby="recurring-paused" className="flex min-w-0 flex-col gap-1">
					<SectionHead id="recurring-paused">{t('paused')}</SectionHead>
					<ul className="-mx-5 flex flex-col">{paused.map((item) => row(item))}</ul>
				</section>
			)}
		</div>
	);
}

/** What an entry that is not booked every month adds to the sum at the top. */
function MonthlyPart({ items, memberId }: { items: RecurringExpense[]; memberId: string }) {
	const t = useTranslations('expenses-recurring.list');
	const locale = useLocale();
	if (items.length === 0) return null;
	const perMonth = (cents: number, item: RecurringExpense) =>
		formatEuroCents(Math.round(cents / item.intervalMonths), item.currency, { locale });
	return (
		<div className="flex flex-col gap-1.5 text-meta text-pretty text-muted-foreground">
			{items.length > CALCULATIONS_SHOWN ? (
				<p>{t('prorated')}</p>
			) : (
				items.map((item) => {
					const own =
						item.splits.find((split) => split.debtorMemberId === memberId)?.amountCents ?? 0;
					return (
						<p key={item.id}>
							{t('monthlyPart', {
								name: item.description,
								amount: perMonth(item.amountCents, item),
								involved: own > 0 ? 'yes' : 'no',
								own: perMonth(own, item),
							})}
						</p>
					);
				})
			)}
		</div>
	);
}
