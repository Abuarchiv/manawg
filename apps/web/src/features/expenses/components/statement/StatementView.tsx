'use client';

import { Check } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { formatEuroCents } from '@/core/utils/money';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { MonthlyStatement } from '@/features/expenses/monthly-statement';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { StatementExpenses } from './StatementExpenses';
import { StatementSpending } from './StatementSpending';
import { monthTitle } from './statement-month';

interface StatementViewProps {
	statement: MonthlyStatement;
	viewerId: string;
	expensesHref: string;
}

/** The month on the phone: what it cost, what is open altogether, who paid and every expense. */
export function StatementView({ statement, viewerId, expensesHref }: StatementViewProps) {
	const t = useTranslations('statement.view');
	const locale = useLocale();
	const { monthKey, members, open, items, settled } = statement;
	const money = (cents: number, currency = 'EUR') => formatEuroCents(cents, currency, { locale });
	const viewer = members.find((member) => member.id === viewerId);
	const viewerOpen = open.filter((row) => row.memberId === viewerId);
	// The member's own transfers first.
	const transfers = [...statement.transfers].sort(
		(a, b) =>
			Number(b.fromId === viewerId || b.toId === viewerId) -
			Number(a.fromId === viewerId || a.toId === viewerId),
	);
	const mostPaid = Math.max(...members.map((member) => member.paidCents), 1);

	return (
		<div className="flex flex-col gap-8 print:hidden">
			<div className="flex flex-col gap-6">
				<StatementSpending statement={statement} money={money} expensesHref={expensesHref} />
				{items.length > 0 && (
					<dl className="flex flex-col gap-3 border-t border-border pt-5">
						<Fact
							label={t('yourShare', { month: monthTitle(monthKey, locale, { month: 'long' }) })}
						>
							{money(viewer?.shareCents ?? 0)}
						</Fact>
						<Fact label={t('youPaid')}>{money(viewer?.paidCents ?? 0)}</Fact>
					</dl>
				)}
			</div>

			{/* Not part of the month above: what is still open counts every month up to the day named. */}
			<section aria-labelledby="statement-open" className="flex flex-col gap-3">
				<div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
					<h2 id="statement-open" className="min-w-0">
						{t('open')}
					</h2>
					<p className="text-meta text-muted-foreground">
						{t('asOf', {
							date: dateTimeFormat(locale, {
								day: 'numeric',
								month: 'short',
								timeZone: 'Europe/Berlin',
							}).format(new Date(statement.asOf)),
						})}
					</p>
				</div>
				{settled ? (
					<p className="flex min-h-19 items-center gap-3.5 text-body font-semibold">
						<span
							aria-hidden
							className="flex size-13 shrink-0 items-center justify-center rounded-full bg-yellow text-on-yellow"
						>
							<Check className="size-6" strokeWidth={2.8} />
						</span>
						{t('settled')}
					</p>
				) : (
					<>
						{viewerOpen.map((row) => (
							<div key={row.currency} className="@container flex flex-col">
								<p className="text-body">{t(row.cents < 0 ? 'youOwe' : 'youGet')}</p>
								<RollingAmount cents={Math.abs(row.cents)} currency={row.currency} rem={2.75} />
							</div>
						))}
						<ul className="flex flex-col">
							{transfers.map((transfer) => (
								<li
									key={`${transfer.fromId}-${transfer.toId}-${transfer.currency}`}
									className="flex min-h-19 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-2"
								>
									<span aria-hidden className="flex shrink-0">
										<MemberAvatar name={transfer.fromName} size={48} />
										<MemberAvatar
											name={transfer.toName}
											size={48}
											className="-ml-2 ring-3 ring-background"
										/>
									</span>
									<span className="flex min-w-[min(100%,6.25rem)] flex-1 flex-col">
										<span className="text-body [overflow-wrap:anywhere]">
											{t('transfer', {
												from: transfer.fromId === viewerId ? 'you' : 'other',
												fromName: transfer.fromName,
												to: transfer.toId === viewerId ? 'you' : 'other',
												toName: transfer.toName,
											})}
										</span>
										<span className="text-lg font-bold whitespace-nowrap">
											{money(transfer.cents, transfer.currency)}
										</span>
									</span>
									{(transfer.fromId === viewerId || transfer.toId === viewerId) && (
										<Link
											href={expensesHref}
											className={buttonVariants({ variant: 'secondary', className: 'ml-auto' })}
										>
											{t('settle')}
										</Link>
									)}
								</li>
							))}
						</ul>
						<p className="text-meta text-pretty text-muted-foreground">{t('openHint')}</p>
					</>
				)}
			</section>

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
				<StatementExpenses items={items} money={money} expensesHref={expensesHref} />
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
