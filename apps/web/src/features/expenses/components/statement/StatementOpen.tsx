'use client';

import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import type { Expense } from '@/features/expenses/expense-types';
import type { MonthlyStatement } from '@/features/expenses/monthly-statement';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { usePreload } from '@/shared/lib/use-preload';

const loadSettlement = () =>
	import('../debts/SettlementSheet').then((module) => module.SettlementSheet);
const SettlementSheet = dynamic(loadSettlement, { ssr: false });

const HEADING_ID = 'statement-open';

/** Not part of the month: what is still open counts every month up to the day named. */
export function StatementOpen({
	statement,
	expenses,
	viewerId,
	shareCode,
	money,
	onSettled,
}: {
	statement: MonthlyStatement;
	expenses: readonly Expense[];
	viewerId: string;
	shareCode: string;
	money: (cents: number, currency?: string) => string;
	onSettled: () => void;
}) {
	const t = useTranslations('statement.view');
	const tSettle = useTranslations('expenses-debts.settle');
	const locale = useLocale();
	usePreload(loadSettlement);
	// The debt as it was when the sheet opened: the list behind it may already be reloaded.
	const [settling, setSettling] = useState<{ debt: SimplifiedDebt; trigger: HTMLElement } | null>(
		null,
	);
	const isMine = (transfer: SimplifiedDebt) =>
		transfer.fromId === viewerId || transfer.toId === viewerId;
	// The member's own transfers first.
	const transfers = statement.transfers.toSorted((a, b) => Number(isMine(b)) - Number(isMine(a)));

	return (
		<section aria-labelledby={HEADING_ID} className="flex flex-col gap-3">
			<div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
				<h2 id={HEADING_ID} tabIndex={-1} className="min-w-0 outline-none">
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
			{statement.settled ? (
				<p className="flex min-h-15 items-center gap-3 text-body font-semibold">
					<span
						aria-hidden
						className="flex size-13 shrink-0 items-center justify-center rounded-full bg-yellow text-on-yellow"
					>
						<CheckIcon className="size-6" strokeWidth={2.8} />
					</span>
					{t('settled')}
				</p>
			) : (
				<>
					{/* With a single payment the list says the same. */}
					{statement.open
						.filter(
							(row) =>
								row.memberId === viewerId &&
								transfers.filter((entry) => isMine(entry) && entry.currency === row.currency)
									.length > 1,
						)
						.map((row) => (
							<div key={row.currency} className="@container flex flex-col">
								<p className="text-body">{t(row.cents < 0 ? 'youOwe' : 'youGet')}</p>
								<RollingAmount cents={Math.abs(row.cents)} currency={row.currency} rem={1.75} />
							</div>
						))}
					<ul className="flex flex-col">
						{transfers.map((transfer) => (
							<li
								key={`${transfer.fromId}-${transfer.toId}-${transfer.currency}`}
								className="flex min-h-15 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-1.5"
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
								{isMine(transfer) && (
									<Button
										variant="secondary"
										className="ml-auto"
										aria-label={tSettle('buttonAria', {
											debtor: transfer.fromName,
											creditor: transfer.toName,
											amount: money(transfer.cents, transfer.currency),
										})}
										onClick={(event) =>
											setSettling({ debt: transfer, trigger: event.currentTarget })
										}
									>
										{tSettle('button')}
									</Button>
								)}
							</li>
						))}
					</ul>
					<p className="text-meta text-pretty text-muted-foreground">{t('openHint')}</p>
				</>
			)}
			{settling && (
				<SettlementSheet
					debt={settling.debt}
					expenses={expenses}
					shareCode={shareCode}
					currentMemberId={viewerId}
					canRemind={false}
					finalFocus={() =>
						settling.trigger.isConnected
							? settling.trigger
							: (document.getElementById(HEADING_ID) ?? true)
					}
					onSettled={onSettled}
					onExited={() => setSettling(null)}
				/>
			)}
		</section>
	);
}
