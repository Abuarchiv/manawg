'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { CATEGORY_TONES } from '@/features/expenses/components/chart-tones';
import {
	CATEGORY_GROUNDS,
	CATEGORY_THINGS,
} from '@/features/expenses/components/ledger/expense-picture';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { Expense } from '@/features/expenses/expense-types';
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
	expenses,
	viewerId,
	money,
	expensesHref,
}: {
	statement: MonthlyStatement;
	expenses: readonly Expense[];
	viewerId: string;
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
				{part && (
					<ThingPhoto
						key={part.category}
						thing={CATEGORY_THINGS[part.category]}
						box={64}
						className="mb-1 duration-300 ease-[cubic-bezier(0.25,1.6,0.5,1)] motion-safe:animate-in zoom-in-50 @max-[8rem]:hidden"
					/>
				)}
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
			<ul
				aria-label={t('categories')}
				className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-x-5 gap-y-1"
			>
				{categories.map((entry, index) => (
					<li key={entry.category} className="flex min-w-0">
						<button
							type="button"
							aria-expanded={index === picked}
							onClick={() => pick(index)}
							className="-mx-2 flex min-h-15 min-w-0 flex-1 items-center gap-2.5 rounded-2xl p-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring aria-expanded:bg-secondary motion-safe:transition-[transform,background-color] motion-safe:duration-150 motion-safe:active:scale-[0.97]"
						>
							{/* The rim has the colour of the ring, the ground the lighter one of the same hue. */}
							<span
								aria-hidden
								className={cn(
									'flex size-[44px] shrink-0 items-center justify-center rounded-full border-[3.5px] border-current',
									CATEGORY_TONES[entry.category],
									CATEGORY_GROUNDS[entry.category],
								)}
							>
								<ThingPhoto thing={CATEGORY_THINGS[entry.category]} box={30} />
							</span>
							<span className="flex min-w-0 flex-col">
								<span className="text-sm leading-tight hyphens-auto text-muted-foreground [overflow-wrap:break-word]">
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
			{part && (
				<div key={part.category} className="duration-200 animate-in fade-in-0 slide-in-from-top-2">
					<ExpenseLines
						label={tCategories(part.category)}
						items={[...shown].reverse()}
						expenses={expenses}
						viewerId={viewerId}
						money={money}
						expensesHref={expensesHref}
					/>
				</div>
			)}
		</>
	);
}
