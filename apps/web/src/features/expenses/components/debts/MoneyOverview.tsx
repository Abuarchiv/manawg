'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { BellIcon } from '@/components/ui/icons';
import { StageSheet } from '@/components/wg/Stage';
import { formatEuroCents } from '@/core/utils/money';
import { getDebtOverview } from '@/features/expenses/debt-overview';
import type { SettlementSummary, SimplifiedDebt } from '@/features/expenses/debt-reduction';
import type { Expense } from '@/features/expenses/expense-types';
import { usePreload } from '@/shared/lib/use-preload';
import type { MemberBalance } from './BalancesSheet';
import { BALANCE_HEADING_ID, MoneyStage } from './MoneyStage';
import { moneyHeadline } from './money-headline';
import { OpenPayments } from './OpenPayments';
import { RemindButton } from './RemindButton';

const loadSettlement = () => import('./SettlementSheet').then((module) => module.SettlementSheet);
const SettlementSheet = dynamic(loadSettlement, { ssr: false });
const loadBalances = () => import('./BalancesSheet').then((module) => module.BalancesSheet);
const BalancesSheet = dynamic(loadBalances, { ssr: false });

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
	onSettled: () => void;
	/** Takes the place of the sum: loading, failed, nothing entered yet. */
	stage?: ReactNode;
	/** The search needs the room: no stage and no open payments. */
	hidden: boolean;
	/** First things on the page, above the sum. */
	lead: ReactNode;
	/** The rest of the page. */
	children: ReactNode;
}

/** What is open, below it the ways to settle it, and the sheets for that. */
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
	usePreload(loadBalances);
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
	/** The page with a text to send, for what a push cannot ask for. */
	const reminders = (
		<Button
			variant="secondary"
			size="lg"
			render={<Link href={remindersHref} />}
			nativeButton={false}
		>
			<BellIcon data-icon="inline-start" aria-hidden />
			{t('remind.idle')}
		</Button>
	);
	// Several debts have a row each; whoever waits for money gets one way to remind them all.
	let actions: ReactNode;
	if (only) {
		actions = (
			<>
				<Button
					size="lg"
					className="min-w-40"
					aria-label={t('settle.buttonAria', {
						debtor: only.fromName,
						creditor: only.toName,
						amount: formatEuroCents(only.cents, only.currency, { locale }),
					})}
					onClick={() => openSettlement(only)}
				>
					{t('settle.button')}
				</Button>
				{canRemind(only) ? (
					<RemindButton
						shareCode={shareCode}
						debtorMemberId={only.fromId}
						creditorMemberId={only.toId}
						currency={only.currency ?? 'EUR'}
						currentMemberId={currentMemberId}
						debtorName={only.fromName}
					/>
				) : (
					only.toId === currentMemberId && reminders
				)}
			</>
		);
	} else if (headline && !headline.iOwe) {
		actions = reminders;
	}

	return (
		<>
			<StageSheet className="gap-5">
				{lead}
				{!hidden &&
					(stage ?? (
						<MoneyStage headline={headline} complete={headline?.debts.length === personal.length}>
							{actions}
						</MoneyStage>
					))}
				{!hidden && !stage && personal.length > 1 && (
					<OpenPayments
						debts={personal}
						currentMemberId={currentMemberId}
						onSettle={openSettlement}
					/>
				)}
				{children}
			</StageSheet>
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
