'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { formatEuroCents } from '@/core/utils/money';
import { listedMemberBalances } from '@/features/expenses/debt-overview';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import { cn } from '@/shared/lib/cn';
import { debtKey } from './money-headline';

export interface MemberBalance {
	memberId: string;
	memberName: string;
	currency: string;
	balanceCents: number;
	/** False for members who moved out. */
	active?: boolean;
}

/** Where everyone in the flat stands, and what the others still pay each other. */
export function BalancesSheet({
	open,
	onOpenChange,
	balances,
	others,
	currentMemberId,
	statementHref,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	balances: readonly MemberBalance[];
	/** Debts between other members. */
	others: readonly SimplifiedDebt[];
	currentMemberId: string;
	statementHref: string;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses-debts');
	const popupRef = useRef<HTMLDivElement>(null);
	const isMe = (member: MemberBalance) => member.memberId === currentMemberId;
	// The own balance first, then whoever is furthest ahead.
	const rows = listedMemberBalances(balances, (member) => member.active !== false).sort(
		(a, b) => Number(isMe(b)) - Number(isMe(a)) || b.balanceCents - a.balanceCents,
	);
	const largest = Math.max(1, ...rows.map((row) => Math.abs(row.balanceCents)));
	return (
		<Drawer open={open} onOpenChange={onOpenChange}>
			<DrawerContent ref={popupRef} initialFocus={popupRef}>
				<SheetBar title={t('balances.title')} />
				<div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5 pb-4">
					<ul aria-label={t('balances.listLabel')} className="flex flex-col">
						{rows.map((member) => {
							const { balanceCents } = member;
							return (
								<li
									key={`${member.currency}-${member.memberId}`}
									className="flex min-h-17 flex-wrap items-center gap-x-3.5 gap-y-1 py-2"
								>
									<MemberAvatar name={member.memberName} size={52} />
									<span className="flex min-w-[min(100%,7rem)] flex-1 flex-col gap-1.5">
										<span className="flex flex-wrap items-baseline justify-between gap-x-3">
											<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">
												{isMe(member) ? t('balances.you') : member.memberName}
											</span>
											<span
												className={cn(
													'ml-auto text-body font-semibold',
													balanceCents === 0 && 'font-normal text-muted-foreground',
												)}
											>
												{balanceCents === 0
													? t('balances.settled')
													: t(balanceCents > 0 ? 'balances.gets' : 'balances.owes', {
															self: isMe(member) ? 'yes' : 'no',
															amount: formatEuroCents(Math.abs(balanceCents), member.currency, {
																locale,
															}),
														})}
											</span>
										</span>
										<BalanceBar share={balanceCents / largest} />
									</span>
								</li>
							);
						})}
					</ul>
					{others.length > 0 && (
						<section aria-labelledby="other-payments-heading" className="flex flex-col gap-1">
							<h3 id="other-payments-heading" className="text-xl font-bold">
								{t('balances.others')}
							</h3>
							<ul className="flex flex-col">
								{others.map((debt) => (
									<li
										key={debtKey(debt)}
										className="flex min-h-15 flex-wrap items-center gap-x-3 gap-y-1 py-1.5"
									>
										<span aria-hidden className="flex shrink-0 -space-x-2">
											<MemberAvatar name={debt.fromName} size={36} />
											<MemberAvatar
												name={debt.toName}
												size={36}
												className="ring-[2.5px] ring-popover"
											/>
										</span>
										<span className="min-w-[min(100%,7rem)] flex-1 text-sm [overflow-wrap:anywhere]">
											{t('debtLine', {
												debtorSelf: 'no',
												debtor: debt.fromName,
												creditorSelf: 'no',
												creditor: debt.toName,
											})}
										</span>
										<span className="ml-auto text-body font-semibold whitespace-nowrap">
											{formatEuroCents(debt.cents, debt.currency, { locale })}
										</span>
									</li>
								))}
							</ul>
						</section>
					)}
				</div>
				<div className="shrink-0 px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
					<Button
						size="lg"
						variant="secondary"
						className="w-full"
						render={<Link href={statementHref} />}
						nativeButton={false}
					>
						{t('balances.statement')}
					</Button>
				</div>
			</DrawerContent>
		</Drawer>
	);
}

/** Behind to the left of the middle, ahead to the right, all on one scale. */
function BalanceBar({ share }: { share: number }) {
	return (
		<span aria-hidden className="relative block h-1.5 rounded-full bg-secondary">
			<span
				className={cn(
					'absolute inset-y-0 min-w-1.5 rounded-full',
					share > 0 ? 'left-1/2 bg-settled' : 'right-1/2 bg-yellow',
					share === 0 && 'hidden',
				)}
				style={{ width: `${Math.abs(share) * 50}%` }}
			/>
		</span>
	);
}
