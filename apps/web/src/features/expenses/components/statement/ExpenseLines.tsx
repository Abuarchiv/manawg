'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { PersonThing } from '@/components/wg/PersonThing';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { dayLabel } from '@/features/expenses/components/ledger/ledger-days';
import type { Expense } from '@/features/expenses/expense-types';
import type { MonthlyStatement } from '@/features/expenses/monthly-statement';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

interface ExpenseLinesProps {
	items: MonthlyStatement['items'];
	/** The same expenses with who paid and everyone's part. */
	expenses: readonly Expense[];
	viewerId: string;
	money: (cents: number) => string;
	/** The money page, which shows a single expense with everything about it. */
	expensesHref: string;
	label: string;
}

/** Expenses as on the money page, with the viewer's part; each one leads to its entry there. */
export function ExpenseLines({
	items,
	expenses,
	viewerId,
	money,
	expensesHref,
	label,
}: ExpenseLinesProps) {
	const t = useTranslations('expenses.row');
	const formerMember = useTranslations('statement.document')('formerMember');
	const locale = useLocale() as Locale;
	const message = useMessage();
	const byId = new Map(expenses.map((expense) => [expense.id, expense]));
	return (
		<ul aria-label={label} className="flex flex-col">
			{items.map((item) => {
				const payer = item.payerName ?? formerMember;
				const expense = byId.get(item.id);
				const isPayer = expense?.paidByMemberId === viewerId;
				const mine = expense?.splits.find((split) => split.debtorMemberId === viewerId);
				return (
					<li key={item.id}>
						<Link
							href={`${expensesHref}?highlight=${encodeURIComponent(item.id)}`}
							className="-mx-5 flex min-h-15 min-w-0 items-center gap-3 rounded-xl px-5 py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset max-[350px]:gap-2.5 motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
						>
							<PersonThing
								things={[expensePicture(item.description, item.category, locale)]}
								name={item.payerName ?? undefined}
							/>
							<span className="flex min-w-0 flex-1 flex-col gap-0.5">
								<span className="flex flex-wrap items-baseline gap-x-3">
									<span className="line-clamp-2 min-w-[min(100%,5rem)] flex-1 text-body font-semibold hyphens-auto [overflow-wrap:anywhere]">
										{item.description}
									</span>
									<span className="ml-auto text-body font-semibold whitespace-nowrap">
										{money(item.amountCents)}
									</span>
								</span>
								<span className="flex flex-wrap items-center gap-x-3 text-meta text-muted-foreground max-[350px]:text-xs">
									<span>
										{t('paidOn', {
											day: message(dayLabel(new Date(item.occurredAt), new Date(), locale, true)),
											self: isPayer ? 'yes' : 'no',
											name: payer,
										})}
									</span>
									<span className="ml-auto text-right">
										{mine && mine.amountCents > 0
											? t('yourShare', { amount: money(mine.amountCents) })
											: t(isPayer ? 'paidForOthers' : 'notInvolved')}
									</span>
								</span>
							</span>
						</Link>
					</li>
				);
			})}
		</ul>
	);
}
