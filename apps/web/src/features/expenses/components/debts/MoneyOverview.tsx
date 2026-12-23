'use client';

import { Bell } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatEuroCents } from '@/core/utils/money';
import { getDebtOverview } from '@/features/expenses/debt-overview';
import type { SettlementSummary, SimplifiedDebt } from '@/features/expenses/debt-reduction';
import type { Expense } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';
import { usePreload } from '@/shared/lib/use-preload';
import type { MemberBalance } from './BalancesSheet';
import { BALANCE_HEADING_ID, MoneyStage, TornSheet } from './MoneyStage';
import { moneyHeadline } from './money-headline';
import { OpenPayments } from './OpenPayments';
import { RemindButton } from './RemindButton';

const loadSettlement = () => import('./SettlementSheet').then((module) => module.SettlementSheet);
const SettlementSheet = dynamic(loadSettlement);
const BalancesSheet = dynamic(() =>
	import('./BalancesSheet').then((module) => module.BalancesSheet),
);

/** A second button on the coloured ground. */
const ON_STAGE = 'bg-background dark:bg-secondary';

interface MoneyOverviewProps {
	directDebts: readonly SimplifiedDebt[];
	summary: SettlementSummary;
	balances: readonly MemberBalance[];
	expenses: readonly Expense[];
	shareCode: string;
	currentMemberId: string;
	statementHref: string;
	remindersHref: string;
	/** Also opened from the menu of the ledger. */
	balancesOpen: boolean;
	onBalancesOpenChange: (open: boolean) => void;
	onSettled: (message?: string) => void;
	/** Takes the place of the sum: loading, failed, nothing entered yet. */
	stage?: ReactNode;
	/** The search needs the room: no stage and no open payments. */
	hidden: boolean;
	/** First things on the white sheet, above the open payments. */
	lead: ReactNode;
	/** The rest of the page, inside the same white sheet. */
	children: ReactNode;
}

/** The stage with what is open, and the sheets that settle it. */
export function MoneyOverview({
	directDebts,
	summary,
	balances,
	expenses,
	shareCode,
	currentMemberId,
	statementHref,
	remindersHref,
	balancesOpen,
	onBalancesOpenChange,
	onSettled,
	stage,
	hidden,
	lead,
	children,
}: MoneyOverviewProps) {
	const locale = useLocale();
	usePreload(loadSettlement);
	const t = useTranslations('expenses-debts');
	const { personal, others } = useMemo(() => {
		const overview = getDebtOverview(directDebts, currentMemberId, summary);
		return { ...overview, personal: overview.personal.toSorted((a, b) => b.cents - a.cents) };
	}, [directDebts, currentMemberId, summary]);
	const headline = moneyHeadline(personal, currentMemberId);
	// The debt as it was when the sheet opened: the lists behind it may already be reloaded.
	const [settling, setSettling] = useState<{ debt: SimplifiedDebt; key: number } | null>(null);
	const triggerRef = useRef<Element | null>(null);

	function openSettlement(debt: SimplifiedDebt): void {
		triggerRef.current = document.activeElement;
		setSettling((current) => ({ debt, key: (current?.key ?? 0) + 1 }));
	}

	/** Only a debt that expenses of the two back up can be reminded of. */
	const canRemind = (debt: SimplifiedDebt) =>
		debt.toId === currentMemberId &&
		directDebts.some(
			(direct) =>
				direct.fromId === debt.fromId && direct.toId === debt.toId && direct.cents >= debt.cents,
		);

	const only = personal.length === 1 ? personal[0] : undefined;
	const hasBalances = balances.filter((member) => member.active !== false).length > 2;
	// Several debts have a row each; whoever waits for money gets one way to remind them all.
	let actions: ReactNode;
	if (only) {
		actions = (
			<>
				<Button
					size="lg"
					aria-label={t('settle.buttonAria', {
						debtor: only.fromName,
						creditor: only.toName,
						amount: formatEuroCents(only.cents, only.currency, { locale }),
					})}
					onClick={() => openSettlement(only)}
				>
					{t('settle.button')}
				</Button>
				{canRemind(only) && (
					<RemindButton
						shareCode={shareCode}
						debtorMemberId={only.fromId}
						creditorMemberId={only.toId}
						currency={only.currency ?? 'EUR'}
						currentMemberId={currentMemberId}
						debtorName={only.fromName}
						className={cn('min-h-13 border-transparent px-5 text-base text-foreground', ON_STAGE)}
					/>
				)}
			</>
		);
	} else if (headline && !headline.iOwe) {
		actions = (
			<Button
				variant="secondary"
				className={ON_STAGE}
				render={<Link href={remindersHref} />}
				nativeButton={false}
			>
				<Bell data-icon="inline-start" aria-hidden />
				{t('remind.idle')}
			</Button>
		);
	}
	if (!headline || (only && !canRemind(only))) {
		actions = (
			<>
				{actions}
				<Button
					size="lg"
					variant="secondary"
					className={ON_STAGE}
					{...(hasBalances
						? { onClick: () => onBalancesOpenChange(true) }
						: { render: <Link href={statementHref} />, nativeButton: false })}
				>
					{hasBalances ? t('balances.short') : t('balances.statement')}
				</Button>
			</>
		);
	}

	return (
		<>
			{!hidden &&
				(stage ?? (
					<MoneyStage headline={headline} complete={headline?.debts.length === personal.length}>
						{actions}
					</MoneyStage>
				))}
			<TornSheet>
				{lead}
				{!hidden && personal.length > 1 && (
					<OpenPayments
						debts={personal}
						currentMemberId={currentMemberId}
						onSettle={openSettlement}
					/>
				)}
				{children}
			</TornSheet>
			{settling && (
				<SettlementSheet
					key={settling.key}
					debt={settling.debt}
					expenses={expenses}
					shareCode={shareCode}
					currentMemberId={currentMemberId}
					canRemind={canRemind(settling.debt)}
					finalFocus={() => {
						const trigger = triggerRef.current;
						if (trigger instanceof HTMLElement && trigger.isConnected && trigger.tabIndex >= 0) {
							return trigger;
						}
						return document.getElementById(BALANCE_HEADING_ID) ?? true;
					}}
					onSettled={onSettled}
					onExited={() => setSettling(null)}
				/>
			)}
			<BalancesSheet
				open={balancesOpen}
				onOpenChange={onBalancesOpenChange}
				balances={balances}
				others={others}
				currentMemberId={currentMemberId}
				statementHref={statementHref}
			/>
		</>
	);
}
