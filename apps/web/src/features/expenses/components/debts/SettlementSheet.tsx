'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { Collapsible, CollapsiblePanel } from '@/components/animate-ui/primitives/base/collapsible';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { formatEuroCents } from '@/core/utils/money';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import type { Expense } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';
import { CATEGORY_GROUNDS } from '../ledger/expense-picture';
import { RollingAmount } from '../ledger/RollingAmount';
import { TORN } from './MoneyStage';
import { PayButton, type PayState } from './PayButton';
import { RemindButton } from './RemindButton';
import { SettlementShares } from './SettlementShares';
import { useDebtSettlement } from './use-debt-settlement';

/** What the answer of the server adds unfolds; a choice afterwards leaves every row in its place. */
const UNFOLD = { duration: 0.25, ease: 'easeOut' } as const;
/** The unfolding panel clips its edges; focus rings need room inside it. */
const RING_ROOM = '-m-2 p-2';

/**
 * Records a payment that already happened. The large number is the payment, and only the button at
 * the end records it.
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
	onSettled: () => void;
	/** Fires after the exit animation; the sheet can unmount. */
	onExited: () => void;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses-debts.review');
	const tSettle = useTranslations('expenses-debts.settle');
	const tForm = useTranslations('common.form');
	const settlement = useDebtSettlement({ debt, shareCode, currentMemberId, onSettled });
	const { preview, paidCents, error, close, review } = settlement;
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
	const rest = allCents - cents;
	const people = {
		fromSelf: debt.fromId === currentMemberId ? 'yes' : 'no',
		from: debt.fromName,
		toSelf: debt.toId === currentMemberId ? 'yes' : 'no',
		to: debt.toName,
	};
	const status = { where: t('where', people), paid: paidCents === null ? 'no' : 'yes' };
	let state: PayState = 'ready';
	if (paidCents !== null) state = 'done';
	else if (settlement.settling) state = 'saving';
	else if (settlement.checking) state = 'checking';

	return (
		<Drawer
			open={settlement.reviewOpen}
			onOpenChange={(open) => !open && close()}
			onOpenChangeComplete={(open) => {
				if (open) return;
				settlement.sayFarewell();
				onExited();
			}}
		>
			<DrawerContent
				ref={popupRef}
				initialFocus={popupRef}
				finalFocus={finalFocus}
				aria-busy={settlement.checking}
				className={cn(
					'bg-[radial-gradient(20rem_13rem_at_78%_11rem,rgb(255_255_255/0.6),transparent)] dark:bg-none',
					CATEGORY_GROUNDS.other,
				)}
			>
				{/* A payment on its way cannot be called back, so the sheet stays until the answer is there. */}
				<div
					inert={settlement.settling}
					className="[--secondary:rgb(255_255_255/0.6)] dark:[--secondary:rgb(255_255_255/0.14)] [&_button]:transition-opacity inert:[&_button]:opacity-40"
				>
					<SheetBar
						title={t('title')}
						action={
							canRemind ? (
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
					<div className="flex flex-col items-center gap-0.5 px-5 pt-1 pb-7 text-center">
						<p className="text-lg font-semibold [overflow-wrap:anywhere]">
							<span className="sr-only">{`${t('payer', people)} ${t('payee', people)}`}</span>
							<span
								aria-hidden
								className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
							>
								<span className="flex items-center gap-2">
									<MemberAvatar name={debt.fromName} size={40} />
									{t('payer', people)}
								</span>
								<span className="flex items-center gap-2">
									<MemberAvatar name={debt.toName} size={40} />
									{t('payee', people)}
								</span>
							</span>
						</p>
						<RollingAmount
							cents={cents}
							currency={debt.currency}
							rem={4.5}
							// As tall for a long amount as for a short one, so that a choice moves nothing below.
							className="min-h-[min(5rem,24vw)] content-center justify-center"
						/>
						<p
							aria-live="polite"
							className="text-body font-medium text-balance [overflow-wrap:anywhere] max-[350px]:min-h-[2lh]"
						>
							{!preview
								? t('open', status)
								: rest > 0
									? t('rest', { ...status, rest: money(rest) })
									: t('restNone', status)}
						</p>
					</div>
					{/* The shadow keeps the ground white when the scroll area bounces at its end. */}
					<div
						className={cn(
							'relative flex flex-1 flex-col gap-3 bg-popover px-5 pt-4 pb-4 shadow-[0_12rem_0_var(--popover)]',
							TORN,
						)}
					>
						<Collapsible open={preview !== null} className="empty:hidden">
							<CollapsiblePanel
								transition={UNFOLD}
								className={cn('flex flex-col gap-3', RING_ROOM)}
							>
								{hasChoice && (
									<AmountChoice
										legend={t('howMuch', people)}
										options={[
											{ label: t('all'), detail: t('allDetail'), amount: money(allCents) },
											{ label: t('part'), detail: t('partDetail'), amount: money(partCents) },
										]}
										chosen={wantsAll ? 0 : 1}
										onChoose={(index) => {
											setWantsAll(index === 0);
											settlement.forgetFailure();
										}}
										disabled={state !== 'ready'}
									/>
								)}
								{preview && partCents > 0 ? (
									<SettlementShares
										splits={preview.splits}
										ofPart={hasChoice}
										currency={debt.currency}
										expenses={expenses}
										shareCode={shareCode}
										onLeave={close}
									/>
								) : (
									<p className="text-body text-pretty">{t('noShares')}</p>
								)}
							</CollapsiblePanel>
						</Collapsible>
						<p className="text-sm text-pretty whitespace-pre-line text-muted-foreground">
							{t('note')}
						</p>
					</div>
				</div>
				{/* What scrolls fades out above the button. */}
				<div className="relative flex shrink-0 flex-col gap-3 bg-popover px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-popover">
					{error && (
						<Alert variant="destructive">
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}
					<PayButton
						to={debt.toName}
						state={state}
						onPay={() => void (inCash ? settlement.settleCash() : settlement.settle())}
					>
						{state === 'checking' && tSettle('checking')}
						{state === 'ready' && t(inCash ? 'recordCash' : 'recordPaid', { amount: money(cents) })}
						{state === 'saving' && tForm('saving')}
						{state === 'done' && t('recorded')}
					</PayButton>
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
					className="group/choice relative flex min-h-16 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-3xl px-4 py-2 max-[350px]:px-3 ring-1 ring-border transition-[background-color,box-shadow] ring-inset has-checked:bg-lemon has-checked:ring-2 has-checked:ring-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-default"
				>
					<input
						type="radio"
						name={name}
						checked={index === chosen}
						onChange={() => onChoose(index)}
						className="peer absolute inset-0 size-full cursor-[inherit] opacity-0"
					/>
					<span className="flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-muted-foreground text-transparent transition-colors peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background">
						<CheckIcon aria-hidden strokeWidth={3} className="size-3.5" />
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
