'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { dayLabel } from '@/features/expenses/components/ledger/ledger-days';
import type { Expense } from '@/features/expenses/expense-types';
import type { MonthlyStatement } from '@/features/expenses/monthly-statement';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

const EXPENSES_SHOWN = 5;

interface ExpensesProps {
	items: MonthlyStatement['items'];
	/** The same expenses with who paid and everyone's part. */
	expenses: readonly Expense[];
	viewerId: string;
	money: (cents: number) => string;
	/** The money page, which shows a single expense with everything about it. */
	expensesHref: string;
}

/** Expenses as on the money page, with the viewer's part; each one leads to its entry there. */
export function ExpenseLines({
	items,
	expenses,
	viewerId,
	money,
	expensesHref,
	label,
}: ExpensesProps & { label?: string }) {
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
							className="-mx-5 flex min-h-18.5 min-w-0 items-center gap-3.5 rounded-xl px-5 py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset max-[350px]:gap-2.5 motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
						>
							<span aria-hidden className="relative shrink-0">
								<span className="flex size-[56px] items-center justify-center">
									<ThingPhoto thing={expensePicture(item.description, item.category)} box={62} />
								</span>
								<MemberAvatar
									name={payer}
									size={24}
									className="absolute -right-1.5 -bottom-1 ring-[2.5px] ring-background"
								/>
							</span>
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

/** Every expense of the month, the newest first; a long month opens on request. */
export function StatementExpenses({ items, ...lines }: ExpensesProps) {
	const t = useTranslations('statement');
	const [all, setAll] = useState(false);
	const newestFirst = [...items].reverse();
	return (
		<section aria-labelledby="statement-expenses" className="flex flex-col gap-2">
			<SectionHead id="statement-expenses">{t('document.allExpenses')}</SectionHead>
			<ExpenseLines items={all ? newestFirst : newestFirst.slice(0, EXPENSES_SHOWN)} {...lines} />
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
