'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { Stage, StageSheet } from '@/components/wg/Stage';
import { formatEuroCents } from '@/core/utils/money';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { Expense } from '@/features/expenses/expense-types';
import { berlinMonthKey, type MonthlyStatement } from '@/features/expenses/monthly-statement';
import type { Thing } from '@/shared/things';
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
	/** The month with the way to its neighbours. */
	nav: ReactNode;
	/** What can be done with the statement. */
	children?: ReactNode;
}

/** The month on the phone: what it cost, what is open altogether, who paid and every expense. */
export function StatementView({
	statement,
	expenses,
	viewerId,
	shareCode,
	expensesHref,
	onSettled,
	nav,
	children,
}: StatementViewProps) {
	const t = useTranslations('statement.view');
	const locale = useLocale();
	const { monthKey, members, items } = statement;
	const money = (cents: number, currency = 'EUR') => formatEuroCents(cents, currency, { locale });
	const viewer = members.find((member) => member.id === viewerId);
	const month = monthTitle(monthKey, locale, { month: 'long' });
	const mostPaid = Math.max(...members.map((member) => member.paidCents), 1);

	return (
		<div className="print:hidden">
			<StatementStage nav={nav} thing={items.length > 0 ? undefined : 'piggy'}>
				{items.length === 0 ? (
					<h2 className="w-[62%] text-2xl leading-tight font-extrabold tracking-[-0.03em] text-balance">
						{t('empty', {
							month,
							current: monthKey === berlinMonthKey(new Date(statement.asOf)) ? 'yes' : 'no',
						})}
					</h2>
				) : (
					<>
						<p className="text-body font-semibold">{t('total')}</p>
						<RollingAmount
							cents={statement.totalCents}
							currency="EUR"
							rem={3.25}
							className="w-[calc(100%-64px)]"
						/>
					</>
				)}
			</StatementStage>
			<StageSheet>
				{items.length > 0 && (
					<div className="flex flex-col gap-5">
						<dl className="flex flex-wrap gap-x-6 gap-y-3">
							<Fact label={t('yourShare', { month })}>{money(viewer?.shareCents ?? 0)}</Fact>
							<Fact label={t('youPaid')}>{money(viewer?.paidCents ?? 0)}</Fact>
						</dl>
						<StatementSpending
							key={monthKey}
							statement={statement}
							expenses={expenses}
							viewerId={viewerId}
							money={money}
							expensesHref={expensesHref}
						/>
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
								<li key={member.id} className="flex min-h-15 min-w-0 items-center gap-3 py-1.5">
									<MemberAvatar name={member.name} size={40} />
									<span className="flex min-w-0 flex-1 flex-col gap-1">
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
				{children}
			</StageSheet>
		</div>
	);
}

/** Top of the page: which month it is, and what it adds up to. */
export function StatementStage({
	nav,
	thing,
	children,
}: {
	nav: ReactNode;
	thing?: Thing | undefined;
	children: ReactNode;
}) {
	return (
		<Stage className="min-h-32 gap-3">
			{thing && (
				<ThingPhoto
					thing={thing}
					box={176}
					className="stage-photo absolute -right-14 -bottom-11 max-[350px]:-right-22"
				/>
			)}
			{nav}
			<div className="relative flex flex-col">{children}</div>
		</Stage>
	);
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-1 basis-[35%] flex-col">
			<dt className="text-meta text-muted-foreground">{label}</dt>
			<dd className="text-xl font-bold whitespace-nowrap">{children}</dd>
		</div>
	);
}
