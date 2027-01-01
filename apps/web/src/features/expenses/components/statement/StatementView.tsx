'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Fragment, type ReactNode } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { QuietCard } from '@/components/wg/QuietCard';
import { SectionHead } from '@/components/wg/SectionHead';
import { StageSheet } from '@/components/wg/Stage';
import { formatMoney } from '@/core/utils/money';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { Expense } from '@/features/expenses/expense-types';
import {
	isEmptyMonth,
	type MonthlyStatement,
	monthKeyOf,
	type StatementPart,
} from '@/features/expenses/monthly-statement';
import { StatementOpen } from './StatementOpen';
import { StatementSpending } from './StatementSpending';
import { currencyTitle, monthTitle } from './statement-month';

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

/** The month on the phone: what it cost, by category with every expense, what is open altogether and who paid. */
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
	const { monthKey, parts } = statement;
	const several = parts.length > 1;
	const empty = isEmptyMonth(statement);
	const money = (cents: number, currency: string) => formatMoney(cents, currency, { locale });
	const month = monthTitle(monthKey, locale, { month: 'long' });

	const total = (part: StatementPart | undefined) => {
		if (!part) return null;
		const viewer = part.members.find((member) => member.id === viewerId);
		return (
			<div className="flex w-full min-w-0 flex-col">
				{several && <SectionHead>{currencyTitle(part.currency, locale)}</SectionHead>}
				<p className={several ? 'pt-2 text-body font-medium' : 'text-body font-medium'}>
					{t('total')}
				</p>
				<RollingAmount cents={part.totalCents} currency={part.currency} rem={2.75} />
				<dl className="flex flex-wrap items-end gap-x-6 gap-y-2 pt-3">
					<Fact label={t('yourShare', { month })}>
						{money(viewer?.shareCents ?? 0, part.currency)}
					</Fact>
					<Fact label={t('youPaid')}>{money(viewer?.paidCents ?? 0, part.currency)}</Fact>
				</dl>
			</div>
		);
	};

	return (
		<StageSheet className="print:hidden">
			<div className="flex flex-col items-center gap-4">
				{nav}
				{empty ? (
					<div className="w-full">
						<QuietCard
							thing="piggy"
							title={t('empty', {
								month,
								current:
									monthKey === monthKeyOf(new Date(statement.asOf), statement.timeZone)
										? 'yes'
										: 'no',
							})}
						/>
					</div>
				) : (
					total(parts[0])
				)}
			</div>
			{!empty &&
				parts.map((part, index) => (
					<Fragment key={part.currency}>
						{index > 0 && total(part)}
						<StatementSpending
							key={monthKey}
							part={part}
							expenses={expenses}
							viewerId={viewerId}
							money={(cents) => money(cents, part.currency)}
							expensesHref={expensesHref}
						/>
					</Fragment>
				))}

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

			{!empty &&
				parts.map((part) => (
					<section
						key={part.currency}
						aria-labelledby={`statement-payers-${part.currency}`}
						className="flex flex-col gap-2"
					>
						<SectionHead id={`statement-payers-${part.currency}`}>
							{several ? `${t('payers')} · ${part.currency}` : t('payers')}
						</SectionHead>
						<ul className="flex flex-col">
							{part.members
								.filter((member) => !several || member.paidCents > 0 || member.shareCents > 0)
								.map((member) => (
									<li key={member.id} className="flex min-h-13 min-w-0 items-center gap-3 py-1.5">
										<MemberAvatar name={member.name} size={40} />
										<span className="flex min-w-0 flex-1 flex-col">
											<span className="text-body font-semibold [overflow-wrap:anywhere]">
												{member.id === viewerId ? t('you') : member.name}
											</span>
											<span className="text-meta text-muted-foreground">
												{t('share', { amount: money(member.shareCents, part.currency) })}
											</span>
										</span>
										<span className="text-body font-semibold whitespace-nowrap">
											{money(member.paidCents, part.currency)}
										</span>
									</li>
								))}
						</ul>
					</section>
				))}

			{children}
		</StageSheet>
	);
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-1 basis-[35%] flex-col">
			<dt className="text-meta text-muted-foreground">{label}</dt>
			<dd className="text-lg font-semibold whitespace-nowrap">{children}</dd>
		</div>
	);
}
