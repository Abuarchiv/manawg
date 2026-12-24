'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ChevronDownIcon } from '@/components/ui/icons';
import { ThingTile } from '@/components/ui/thing';
import { CATEGORY_THINGS } from '@/features/expenses/components/ledger/expense-picture';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { Expense } from '@/features/expenses/expense-types';
import type { MonthlyStatement } from '@/features/expenses/monthly-statement';
import { cn } from '@/shared/lib/cn';
import { ExpenseLines } from './StatementExpenses';

/** What the month went into: one row per category; a tap shows its expenses below it. */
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

	return (
		<ul aria-label={t('categories')} className="@container flex flex-col">
			{categories.map(({ category, cents }) => {
				const open = category === picked;
				const spent = items.filter((item) => item.category === category);
				return (
					<li key={category} className="flex min-w-0 flex-col">
						<button
							type="button"
							tabIndex={0}
							aria-expanded={open}
							onClick={() => setPicked(open ? null : category)}
							className="flex min-h-15 min-w-0 items-center gap-3 rounded-xl py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							<ThingTile
								thing={CATEGORY_THINGS[category]}
								size={48}
								className="@max-[12rem]:hidden"
							/>
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="text-body font-semibold hyphens-auto [overflow-wrap:break-word]">
									{tCategories(category)}
								</span>
								<span className="text-meta text-muted-foreground">
									{t('count', { count: spent.length })}
								</span>
							</span>
							<span className="text-body font-semibold whitespace-nowrap">{money(cents)}</span>
							<ChevronDownIcon
								aria-hidden
								strokeWidth={2.5}
								className={cn(
									'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
									open && 'rotate-180',
								)}
							/>
						</button>
						{open && (
							<div className="pt-1 pb-2 duration-200 animate-in fade-in-0 slide-in-from-top-2">
								<ExpenseLines
									label={tCategories(category)}
									items={spent.reverse()}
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
