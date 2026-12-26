'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { PlusIcon } from '@/components/ui/icons';
import { ThingTile } from '@/components/ui/thing';
import { QuietCard } from '@/components/wg/QuietCard';
import { SectionHead } from '@/components/wg/SectionHead';
import { RowButton } from '@/components/wg/settings/rows';
import { formatEuroCents } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { RecurringRow } from '@/features/expenses/components/recurring/RecurringRow';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import type { Locale } from '@/shared/i18n/locale';

/** More calculations than this below the list would be a wall of text. */
const CALCULATIONS_SHOWN = 2;

/** Typical fixed costs of a flat; each opens the form with its name filled in. */
const SUGGESTIONS = ['rent', 'electricity', 'internet', 'streaming'] as const;

interface RecurringListProps {
	/** Booked by the daily run, the next one first. */
	active: RecurringExpense[];
	paused: RecurringExpense[];
	members: MemberOption[];
	memberId: string;
	/** Entry with a running request. */
	pendingId: string | null;
	/** Focus target after deleting an entry or dismissing the suggestion; rendered even when the list is empty. */
	listRef: Ref<HTMLDivElement>;
	onOpen: (recurringExpense: RecurringExpense) => void;
	onTogglePause: (recurringExpense: RecurringExpense) => void;
	onSuggest: (description: string) => void;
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
	onSuggest,
}: RecurringListProps) {
	const locale = useLocale() as Locale;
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
				<>
					<QuietCard thing="bulb" title={t('emptyTitle')}>
						{t('emptyHint')}
					</QuietCard>
					<section aria-labelledby="recurring-suggestions" className="flex min-w-0 flex-col gap-1">
						<SectionHead id="recurring-suggestions">{t('suggestions')}</SectionHead>
						<ul className="flex flex-col">
							{SUGGESTIONS.map((key) => {
								const name = t(`suggestion.${key}`);
								return (
									<li key={key}>
										<RowButton
											lead={<ThingTile thing={expensePicture(name, 'housing', locale)} size={48} />}
											label={name}
											onClick={() => onSuggest(name)}
										>
											<PlusIcon className="ml-auto size-6 shrink-0" aria-hidden />
										</RowButton>
									</li>
								);
							})}
						</ul>
					</section>
				</>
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
