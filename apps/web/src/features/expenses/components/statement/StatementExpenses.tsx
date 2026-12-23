'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import type { MonthlyStatement } from '@/features/expenses/monthly-statement';
import { dateTimeFormat } from '@/shared/i18n/intl';

const EXPENSES_SHOWN = 5;

interface ExpensesProps {
	items: MonthlyStatement['items'];
	money: (cents: number) => string;
	/** The money page, which shows a single expense with everything about it. */
	expensesHref: string;
}

/** Expenses with their photo, who paid and when; each one leads to its entry on the money page. */
export function ExpenseLines({
	items,
	money,
	expensesHref,
	label,
}: ExpensesProps & { label?: string }) {
	const t = useTranslations('statement.document');
	const locale = useLocale();
	const day = dateTimeFormat(locale, {
		day: 'numeric',
		month: 'short',
		timeZone: 'Europe/Berlin',
	});
	return (
		<ul aria-label={label} className="flex flex-col">
			{items.map((item) => (
				<li key={item.id}>
					<Link
						href={`${expensesHref}?highlight=${encodeURIComponent(item.id)}`}
						className="-mx-5 flex min-h-16 min-w-0 items-center gap-3.5 rounded-xl px-5 py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
					>
						<span className="flex size-13 shrink-0 items-center justify-center">
							<ThingPhoto thing={expensePicture(item.description, item.category)} box={50} />
						</span>
						<span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
							<span className="flex min-w-[min(100%,7rem)] flex-1 flex-col">
								<span className="line-clamp-2 text-body font-semibold hyphens-auto [overflow-wrap:break-word]">
									{item.description}
								</span>
								<span className="text-meta text-muted-foreground">
									{`${item.payerName ?? t('formerMember')}, ${day.format(new Date(item.occurredAt))}`}
								</span>
							</span>
							<span className="ml-auto text-body font-semibold whitespace-nowrap">
								{money(item.amountCents)}
							</span>
						</span>
					</Link>
				</li>
			))}
		</ul>
	);
}

/** Every expense of the month, the newest first; a long month opens on request. */
export function StatementExpenses({ items, money, expensesHref }: ExpensesProps) {
	const t = useTranslations('statement');
	const [all, setAll] = useState(false);
	const newestFirst = [...items].reverse();
	return (
		<section aria-labelledby="statement-expenses" className="flex flex-col gap-2">
			<SectionHead id="statement-expenses">{t('document.allExpenses')}</SectionHead>
			<ExpenseLines
				items={all ? newestFirst : newestFirst.slice(0, EXPENSES_SHOWN)}
				money={money}
				expensesHref={expensesHref}
			/>
			{items.length > EXPENSES_SHOWN && (
				<Button
					variant="secondary"
					className="mt-1 w-full"
					aria-expanded={all}
					onClick={() => setAll((current) => !current)}
				>
					{all ? t('view.showLess') : t('view.showAll', { count: items.length })}
				</Button>
			)}
		</section>
	);
}
