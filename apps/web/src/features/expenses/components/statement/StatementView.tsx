'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { formatEuroCents } from '@/core/utils/money';
import type { Expense } from '@/features/expenses/expense-types';
import { berlinMonthKey, type MonthlyStatement } from '@/features/expenses/monthly-statement';
import { StatementExpenses } from './StatementExpenses';
import { StatementOpen } from './StatementOpen';
import { StatementSpending } from './StatementSpending';
import { monthTitle } from './statement-month';

interface StatementViewProps {
	statement: MonthlyStatement;
	/** Every expense of the flat, not only those of the month. */
	expenses: readonly Expense[];
	viewerId: string;
	shareCode: string;
	expensesHref: string;
	onSettled: () => void;
}

/** The month on the phone: what it cost, what is open altogether, who paid and every expense. */
export function StatementView({
	statement,
	expenses,
	viewerId,
	shareCode,
	expensesHref,
	onSettled,
}: StatementViewProps) {
	const t = useTranslations('statement.view');
	const locale = useLocale();
	const { monthKey, members, items } = statement;
	const money = (cents: number, currency = 'EUR') => formatEuroCents(cents, currency, { locale });
	const viewer = members.find((member) => member.id === viewerId);
	const month = monthTitle(monthKey, locale, { month: 'long' });
	const mostPaid = Math.max(...members.map((member) => member.paidCents), 1);

	return (
		<div className="flex flex-col gap-8 print:hidden">
			{items.length === 0 ? (
				<div className="flex flex-col items-center gap-5 pt-2 text-center">
					<ThingPhoto thing="piggy" box={176} className="thing-shadow" />
					<h2 className="max-w-[22ch] text-balance">
						{t('empty', {
							month,
							current: monthKey === berlinMonthKey(new Date(statement.asOf)) ? 'yes' : 'no',
						})}
					</h2>
				</div>
			) : (
				<div className="flex flex-col gap-6">
					<StatementSpending
						statement={statement}
						expenses={expenses}
						viewerId={viewerId}
						money={money}
						expensesHref={expensesHref}
					/>
					<dl className="flex flex-col gap-3 border-t border-border pt-5">
						<Fact label={t('yourShare', { month })}>{money(viewer?.shareCents ?? 0)}</Fact>
						<Fact label={t('youPaid')}>{money(viewer?.paidCents ?? 0)}</Fact>
					</dl>
				</div>
			)}

			{expenses.length > 0 && (
				<StatementOpen
					statement={statement}
					expenses={expenses}
					viewerId={viewerId}
					shareCode={shareCode}
					money={money}
					onSettled={onSettled}
				/>
			)}

			{items.length > 0 && (
				<section aria-labelledby="statement-payers" className="flex flex-col gap-2">
					<SectionHead id="statement-payers">{t('payers')}</SectionHead>
					<ul className="flex flex-col">
						{members.map((member) => (
							<li key={member.id} className="flex min-h-19 min-w-0 items-center gap-3.5 py-2">
								<MemberAvatar name={member.name} size={48} />
								<span className="flex min-w-0 flex-1 flex-col gap-1.5">
									<span className="flex flex-wrap items-baseline justify-between gap-x-3">
										<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">
											{member.id === viewerId ? t('you') : member.name}
										</span>
										<span className="ml-auto text-body font-semibold whitespace-nowrap">
											{money(member.paidCents)}
										</span>
									</span>
									<span aria-hidden className="h-2 overflow-hidden rounded-full bg-secondary">
										<span
											className="block h-full rounded-full"
											style={{
												width: `${(member.paidCents / mostPaid) * 100}%`,
												background: memberTint(member.name).backgroundColor,
											}}
										/>
									</span>
									<span className="text-meta text-muted-foreground">
										{t('share', { amount: money(member.shareCents) })}
									</span>
								</span>
							</li>
						))}
					</ul>
				</section>
			)}

			{items.length > 0 && (
				<StatementExpenses
					items={items}
					expenses={expenses}
					viewerId={viewerId}
					money={money}
					expensesHref={expensesHref}
				/>
			)}
		</div>
	);
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-wrap items-baseline justify-between gap-x-3">
			<dt className="min-w-0 text-body">{label}</dt>
			<dd className="ml-auto text-body font-semibold whitespace-nowrap">{children}</dd>
		</div>
	);
}
