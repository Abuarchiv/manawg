'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { formatEuroCents } from '@/core/utils/money';
import { RecurringRow } from '@/features/expenses/components/recurring/RecurringRow';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';

/** More calculations than this below the list would be a wall of text. */
const CALCULATIONS_SHOWN = 2;

interface RecurringListProps {
	/** Booked by the daily run, the next one first. */
	active: RecurringExpense[];
	paused: RecurringExpense[];
	members: MemberOption[];
	memberId: string;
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
	pendingId,
	listRef,
	onOpen,
	onTogglePause,
}: RecurringListProps) {
	const t = useTranslations('expenses-recurring.list');
	const row = (item: RecurringExpense) => (
		<RecurringRow
			key={item.id}
			recurringExpense={item}
			members={members}
			pending={pendingId === item.id}
			onOpen={onOpen}
			onTogglePause={onTogglePause}
		/>
	);
	return (
		<div ref={listRef} tabIndex={-1} className="flex min-w-0 flex-col gap-6 outline-none">
			{active.length + paused.length === 0 && (
				<div className="flex flex-col items-center gap-1 pt-6 text-center">
					<ThingPhoto thing="router" box={168} className="mb-4" />
					<p className="text-2xl font-cut text-balance">{t('emptyTitle')}</p>
					<p className="max-w-72 text-body text-pretty text-muted-foreground">{t('emptyHint')}</p>
				</div>
			)}
			{active.length > 0 && (
				<section aria-labelledby="recurring-next" className="flex min-w-0 flex-col gap-1">
					<SectionHead id="recurring-next">{t('next')}</SectionHead>
					<ul className="-mx-5 flex flex-col">{active.map(row)}</ul>
					<MonthlyPart
						items={active.filter((item) => item.intervalMonths > 1)}
						memberId={memberId}
					/>
				</section>
			)}
			{paused.length > 0 && (
				<section aria-labelledby="recurring-paused" className="flex min-w-0 flex-col gap-1">
					<SectionHead id="recurring-paused">{t('paused')}</SectionHead>
					<ul className="-mx-5 flex flex-col">{paused.map(row)}</ul>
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
