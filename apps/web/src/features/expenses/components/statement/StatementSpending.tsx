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

/** What the month went into: one broad bar per category; a tap shows its expenses below it. */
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
		<ul aria-label={t('categories')} className="@container flex flex-col gap-2">
			{categories.map(({ category, cents }) => {
				const open = category === picked;
				return (
					<li key={category} className="flex min-w-0 flex-col">
						<button
							type="button"
							aria-expanded={open}
							onClick={() => setPicked(open ? null : category)}
							className="relative flex min-h-18 min-w-0 items-center gap-3 overflow-hidden rounded-[1.375rem] py-2 pr-1 pl-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							<span
								aria-hidden
								className={cn(
									'absolute inset-y-0 left-0 min-w-19 rounded-[1.375rem] duration-500 ease-out motion-safe:animate-in motion-safe:slide-in-from-left',
									CATEGORY_GROUNDS[category],
								)}
								style={{ width: `${(cents / largest) * 100}%` }}
							/>
							<span
								aria-hidden
								className="relative flex size-14 shrink-0 items-center justify-center @max-[12rem]:hidden"
							>
								<ThingPhoto thing={CATEGORY_THINGS[category]} box={58} className="thing-shadow" />
							</span>
							<span className="relative flex min-w-0 flex-1 flex-col pr-3">
								<span className="min-w-0 text-body leading-tight font-semibold hyphens-auto [overflow-wrap:break-word]">
									{tCategories(category)}
								</span>{' '}
								<span className="text-lg font-bold whitespace-nowrap">{money(cents)}</span>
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
