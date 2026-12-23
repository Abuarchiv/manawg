'use client';

import { Check } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { SheetBar } from '@/components/wg/SheetBar';
import { formatEuroCents } from '@/core/utils/money';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import type { Expense } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';
import { CATEGORY_GROUNDS } from '../ledger/expense-picture';
import { RollingAmount } from '../ledger/RollingAmount';
import { TORN } from './MoneyStage';
import { PayTrack } from './PayTrack';
import { RemindButton } from './RemindButton';
import { SettlementShares } from './SettlementShares';
import { useDebtSettlement } from './use-debt-settlement';

/**
 * Records a payment that already happened. The large number is the payment: the slider and the
 * button both record exactly that amount.
 */
export function SettlementSheet({
	debt,
	expenses,
	shareCode,
	currentMemberId,
	canRemind,
	finalFocus,
	onSettled,
	onExited,
}: {
	debt: SimplifiedDebt;
	expenses: readonly Expense[];
	shareCode: string;
	currentMemberId: string;
	canRemind: boolean;
	finalFocus: () => HTMLElement | true;
	onSettled: (message?: string) => void;
	/** Fires after the exit animation; the sheet can unmount. */
	onExited: () => void;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses-debts.review');
	const tSettle = useTranslations('expenses-debts.settle');
	const settlement = useDebtSettlement({ debt, shareCode, currentMemberId, onSettled });
	const { reviewOpen, close, settling, preview, paidCents, error, review, settle, settleCash } =
		settlement;
	const [wantsAll, setWantsAll] = useState(true);
	const popupRef = useRef<HTMLDivElement>(null);
	const reviewRef = useRef(review);
	useEffect(() => void reviewRef.current(), []);

	const money = (cents: number) => formatEuroCents(cents, debt.currency, { locale });
	const partCents = preview?.settleableCents ?? 0;
	const allCents = preview?.netCents ?? debt.cents;
	const hasChoice = partCents > 0 && allCents > partCents;
	// Expenses cover only a part of some debts; the whole of it can then only be a cash payment.
	const inCash = partCents === 0 || (hasChoice && wantsAll);
	const cents = paidCents ?? (inCash ? allCents : partCents);
	const done = paidCents !== null;
	const busy = settling || done;
	const iPay = debt.fromId === currentMemberId;
	const iGet = debt.toId === currentMemberId;
	const record = () => void (inCash ? settleCash() : settle());

	let status: string;
	if (done) status = t('recorded');
	else if (!preview) status = t('totalOpen');
	else if (allCents > cents)
		status = t('rest', { total: money(allCents), rest: money(allCents - cents) });
	else status = t('restNone');

	return (
		<Drawer
			open={reviewOpen}
			onOpenChange={(open) => !open && close()}
			onOpenChangeComplete={(open) => !open && onExited()}
		>
			<DrawerContent
				ref={popupRef}
				initialFocus={popupRef}
				finalFocus={finalFocus}
				aria-busy={!preview}
				className={cn(
					'bg-[radial-gradient(20rem_13rem_at_78%_11rem,rgb(255_255_255/0.6),transparent)] dark:bg-none',
					CATEGORY_GROUNDS.other,
				)}
			>
				<div className="[--secondary:rgb(255_255_255/0.6)] dark:[--secondary:rgb(255_255_255/0.14)]">
					<SheetBar
						title={t('title')}
						action={
							iGet && canRemind ? (
								<RemindButton
									iconOnly
									shareCode={shareCode}
									debtorMemberId={debt.fromId}
									creditorMemberId={debt.toId}
									currency={debt.currency ?? 'EUR'}
									currentMemberId={currentMemberId}
									debtorName={debt.fromName}
								/>
							) : undefined
						}
					/>
				</div>
				<div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
					<div className="flex flex-col items-center gap-0.5 px-5 pt-1 pb-8 text-center">
						<p className="text-lg font-semibold [overflow-wrap:anywhere]">
							{t('fromTo', {
								fromSelf: iPay ? 'yes' : 'no',
								from: debt.fromName,
								toSelf: iGet ? 'yes' : 'no',
								to: debt.toName,
							})}
						</p>
						<RollingAmount
							cents={cents}
							currency={debt.currency}
							rem={4.5}
							className="justify-center"
						/>
						<p aria-live="polite" className="text-body font-medium text-balance">
							{status}
						</p>
						<div className="mt-4 w-full">
							<PayTrack
								from={debt.fromName}
								to={debt.toName}
								hint={t('dragHint', {
									amount: money(cents),
									toSelf: iGet ? 'yes' : 'no',
									to: debt.toName,
								})}
								disabled={!preview || busy}
								saving={settling}
								done={done}
								onArrive={record}
							/>
						</div>
					</div>
					{/* The shadow keeps the ground white when the scroll area bounces at its end. */}
					<div
						className={cn(
							'relative flex flex-1 flex-col gap-3 bg-popover px-5 pt-4 pb-3 shadow-[0_12rem_0_var(--popover)]',
							TORN,
						)}
					>
						{hasChoice && (
							<AmountChoice
								legend={t('howMuch', { fromSelf: iPay ? 'yes' : 'no', from: debt.fromName })}
								options={[
									{ label: t('all'), detail: t('allDetail'), amount: money(allCents) },
									{ label: t('part'), detail: t('partDetail'), amount: money(partCents) },
								]}
								chosen={wantsAll ? 0 : 1}
								onChoose={(index) => setWantsAll(index === 0)}
								disabled={busy}
							/>
						)}
						{preview && preview.splits.length > 0 && (
							<SettlementShares
								splits={preview.splits}
								title={t(hasChoice ? 'sharesInPart' : 'shares', { count: preview.splits.length })}
								currency={debt.currency}
								expenses={expenses}
								shareCode={shareCode}
								onLeave={close}
							/>
						)}
						{preview && preview.splits.length === 0 && (
							<p className="text-body text-pretty">{t('noShares')}</p>
						)}
						{error && (
							<Alert variant="destructive">
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}
						<p className="text-sm text-pretty text-muted-foreground">{t('note')}</p>
					</div>
				</div>
				<div className="relative flex shrink-0 flex-col bg-popover px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
					<Button
						size="lg"
						className="max-[350px]:px-3"
						disabled={!preview || busy}
						onClick={record}
					>
						{(!preview || settling) && <Spinner data-icon="inline-start" aria-hidden />}
						{!preview
							? tSettle('checking')
							: settling
								? t('saving')
								: t(inCash ? 'recordCash' : 'recordPaid', { amount: money(cents) })}
					</Button>
				</div>
			</DrawerContent>
		</Drawer>
	);
}

/** Two amounts to choose from, each a full row. */
function AmountChoice({
	legend,
	options,
	chosen,
	onChoose,
	disabled,
}: {
	legend: string;
	options: readonly { label: string; detail: string; amount: string }[];
	chosen: number;
	onChoose: (index: number) => void;
	disabled: boolean;
}) {
	const name = useId();
	return (
		<fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2">
			<legend className="mb-2.5 text-lg font-bold tracking-tight [overflow-wrap:anywhere]">
				{legend}
			</legend>
			{options.map(({ label, detail, amount }, index) => (
				<label
					key={label}
					className="group/choice relative flex min-h-17 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-3xl px-4 py-2.5 ring-1 ring-border transition-[background-color,box-shadow] ring-inset has-checked:bg-lemon has-checked:ring-2 has-checked:ring-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-default"
				>
					<input
						type="radio"
						name={name}
						checked={index === chosen}
						onChange={() => onChoose(index)}
						className="peer absolute inset-0 size-full cursor-[inherit] opacity-0"
					/>
					<span className="flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-muted-foreground text-transparent transition-colors peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background">
						<Check aria-hidden strokeWidth={3} className="size-3.5" />
					</span>
					<span className="flex min-w-[min(100%,6rem)] flex-1 flex-col">
						<span className="text-body font-semibold">{label}</span>
						<span className="text-meta text-muted-foreground group-has-checked/choice:text-foreground">
							{detail}
						</span>
					</span>{' '}
					<span className="ml-auto text-lg font-bold whitespace-nowrap">{amount}</span>
				</label>
			))}
		</fieldset>
	);
}
