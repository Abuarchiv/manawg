'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import {
	CATEGORY_GROUNDS,
	CATEGORY_THINGS,
} from '@/features/expenses/components/ledger/expense-picture';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { Expense } from '@/features/expenses/expense-types';
import type { MonthlyStatement } from '@/features/expenses/monthly-statement';
import { cn } from '@/shared/lib/cn';
import { ExpenseLines } from './StatementExpenses';

/** What the month went into: one bar per category; a tap shows its expenses below it. */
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
	const { categories, items } = statement;
	const [picked, setPicked] = useState<ExpenseCategory | null>(null);
	const largest = Math.max(1, ...categories.map((entry) => entry.cents));

	return (
		<ul aria-label={t('categories')} className="@container flex flex-col">
			{categories.map(({ category, cents }) => {
				const open = category === picked;
				return (
					<li key={category} className="flex min-w-0 flex-col">
						<button
							type="button"
							aria-expanded={open}
							onClick={() => setPicked(open ? null : category)}
							className="flex min-h-15 min-w-0 items-center gap-3 rounded-xl py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							<span
								aria-hidden
								className="flex size-11 shrink-0 items-center justify-center @max-[12rem]:hidden"
							>
								<ThingPhoto thing={CATEGORY_THINGS[category]} box={48} className="thing-shadow" />
							</span>
							<span className="flex min-w-0 flex-1 flex-col gap-1">
								<span className="flex flex-wrap items-baseline justify-between gap-x-3 text-body leading-tight font-semibold">
									<span className="min-w-0 hyphens-auto [overflow-wrap:break-word]">
										{tCategories(category)}
									</span>{' '}
									<span className="ml-auto whitespace-nowrap">{money(cents)}</span>
								</span>
								<span aria-hidden className="h-2 overflow-hidden rounded-full bg-secondary">
									<span
										className={cn(
											'block h-full rounded-full dark:brightness-200 duration-500 ease-out motion-safe:animate-in motion-safe:slide-in-from-left',
											CATEGORY_GROUNDS[category],
										)}
										style={{ width: `${(cents / largest) * 100}%` }}
									/>
								</span>
							</span>
						</button>
						{open && (
							<div className="pt-1 pb-2 duration-200 animate-in fade-in-0 slide-in-from-top-2">
								<ExpenseLines
									label={tCategories(category)}
									items={items.filter((item) => item.category === category).reverse()}
									expenses={expenses}
									viewerId={viewerId}
									money={money}
									expensesHref={expensesHref}
								/>
							</div>
						)}
					</li>
				);
			})}
		</ul>
	);
}
