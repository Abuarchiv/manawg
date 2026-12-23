'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CATEGORY_TONES } from '@/features/expenses/components/chart-tones';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { MonthlyStatement } from '@/features/expenses/monthly-statement';
import { cn } from '@/shared/lib/cn';
import { ExpenseLines } from './StatementExpenses';
import { StatementRing } from './StatementRing';

/**
 * What the month went into: the ring with its sum and the legend. A tap on a part of the ring or
 * its legend shows the sum and the expenses of that category.
 */
export function StatementSpending({
	statement,
	money,
	expensesHref,
}: {
	statement: MonthlyStatement;
	money: (cents: number) => string;
	expensesHref: string;
}) {
	const t = useTranslations('statement.view');
	const tCategories = useTranslations('statement.document.category');
	const { categories, items, totalCents } = statement;
	const [category, setCategory] = useState<ExpenseCategory | null>(null);
	// Another month may not have the category; then the whole month shows again.
	const picked = categories.findIndex((entry) => entry.category === category);
	const part = categories[picked];
	const shown = part ? items.filter((item) => item.category === part.category) : items;
	const pick = (index: number) =>
		setCategory(index === picked ? null : (categories[index]?.category ?? null));

	return (
		<>
			{/* The words inside the ring stop growing where they would run over it. */}
			<StatementRing
				parts={categories.map(({ cents, category: code }) => ({
					cents,
					tone: CATEGORY_TONES[code],
				}))}
				picked={picked}
				onPick={pick}
			>
				<p className="text-[min(var(--text-sm),5.5vw)] leading-snug text-balance text-muted-foreground">
					{part ? tCategories(part.category) : t('total')}
				</p>
				<RollingAmount
					cents={part?.cents ?? totalCents}
					currency="EUR"
					rem={2.5}
					className="justify-center py-0.5"
				/>
				<p className="text-[min(var(--text-sm),5.5vw)] text-muted-foreground">
					{t('expenses', { count: shown.length })}
				</p>
			</StatementRing>
			{categories.length > 0 && (
				<ul
					aria-label={t('categories')}
					className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-x-3 gap-y-1"
				>
					{categories.map((entry, index) => (
						<li key={entry.category} className="flex min-w-0">
							<button
								type="button"
								aria-expanded={index === picked}
								onClick={() => pick(index)}
								className="-mx-2.5 flex min-h-13 min-w-0 flex-1 gap-2.5 rounded-lg px-2.5 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring aria-expanded:bg-secondary motion-safe:transition-[transform,background-color] motion-safe:duration-150 motion-safe:active:scale-[0.97]"
							>
								<span
									aria-hidden
									className={cn(
										'mt-1 size-3 shrink-0 rounded-[4px] bg-current',
										CATEGORY_TONES[entry.category],
									)}
								/>
								<span className="flex min-w-0 flex-col">
									<span className="text-sm hyphens-auto text-muted-foreground [overflow-wrap:break-word]">
										{tCategories(entry.category)}
									</span>{' '}
									<span className="text-body font-semibold whitespace-nowrap">
										{money(entry.cents)}
									</span>
								</span>
							</button>
						</li>
					))}
				</ul>
			)}
			{part && (
				<div key={part.category} className="duration-200 animate-in fade-in-0 slide-in-from-top-2">
					<ExpenseLines
						label={tCategories(part.category)}
						items={[...shown].reverse()}
						money={money}
						expensesHref={expensesHref}
					/>
				</div>
			)}
		</>
	);
}
