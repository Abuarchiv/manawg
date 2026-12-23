'use client';

import { useLocale, useTranslations } from 'next-intl';
import { memo, useState } from 'react';
import { CheckIcon, ClockIcon, PencilIcon, ReceiptIcon, TrashIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { formatEuroCents } from '@/core/utils/money';
import { parseValidDate } from '@/core/utils/time';
import { hasSettledShares } from '@/features/expenses/expense-delete-guard';
import { getExpenseImpact } from '@/features/expenses/expense-impact';
import type { Expense, ExpenseSplit } from '@/features/expenses/expense-types';
import { isUnsent } from '@/features/expenses/hooks/unsent-expense';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { ExpensePoster } from './ExpensePoster';
import { expensePicture, wordBreaks } from './expense-picture';
import { dayLabel } from './ledger-days';

/** An offline-queued expense has only a placeholder id: the server knows nothing to change yet. */
export function isLocked(expense: Expense, pendingIds: ReadonlySet<string>): boolean {
	return pendingIds.has(expense.id) || isUnsent(expense);
}

/**
 * The server lets only the payer or a debtor delete an expense, and refuses once a share someone
 * else settled records money that moved.
 */
export function canDeleteExpense(expense: Expense, memberId: string): boolean {
	return (
		(expense.paidByMemberId === memberId ||
			expense.splits.some((split) => split.debtorMemberId === memberId)) &&
		!hasSettledShares(expense)
	);
}

/** Full bleed, so a swipe uses the whole width: the list around it takes `-mx-5`. */
export const LEDGER_ROW =
	'flex min-h-18.5 w-full min-w-0 items-center gap-3.5 rounded-xl px-5 max-[350px]:gap-2.5 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]';

/** An expense this young was just entered: its picture pops in once the form has made room. */
const FRESH_MS = 8000;

interface ExpenseRowProps {
	expense: Expense;
	pendingIds: ReadonlySet<string>;
	memberName: (id: string) => string;
	currentMemberId: string;
	highlighted: boolean;
	/** An edit of it has not reached the server yet. */
	waiting: boolean;
	/** My open share is already balanced out, so there is nothing left to mark as paid. */
	offset: boolean;
	/** Shows as a picture card instead of a row. */
	large: boolean;
	onOpen: (id: string) => void;
	onEdit: (expense: Expense) => void;
	onAskDelete: (expense: Expense) => void;
	onAskSettle: (expense: Expense, split: ExpenseSplit) => void;
}

/** One expense: its picture with the face of who paid, the amount and what of it is mine. */
export const ExpenseRow = memo(function ExpenseRow({
	expense,
	pendingIds,
	memberName,
	currentMemberId,
	highlighted,
	waiting,
	offset,
	large,
	onOpen,
	onEdit,
	onAskDelete,
	onAskSettle,
}: ExpenseRowProps) {
	const locale = useLocale();
	const t = useTranslations('expenses.row');
	const message = useMessage();
	const money = (cents: number) => formatEuroCents(cents, expense.currency, { locale });
	const [fresh] = useState(() => Date.now() - Date.parse(expense.createdAt) < FRESH_MS);
	const locked = isLocked(expense, pendingIds);
	const isPayer = expense.paidByMemberId === currentMemberId;
	const payer = memberName(expense.paidByMemberId);
	const paidOn = parseValidDate(expense.occurredAt);
	const waits = waiting || (isUnsent(expense) && !pendingIds.has(expense.id));
	const paidBy = t('paidOn', {
		day: message(
			paidOn ? dayLabel(paidOn, new Date(), locale, true) : { key: 'expenses.history.unknownDate' },
		),
		self: isPayer ? 'yes' : 'no',
		name: payer,
	});
	const impact = getExpenseImpact(expense, currentMemberId);
	const mine = expense.splits.find((split) => split.debtorMemberId === currentMemberId);
	const note =
		impact.kind === 'settled'
			? t('statusPaid')
			: impact.kind === 'own'
				? t('onlyYou')
				: mine && mine.amountCents > 0
					? t('yourShare', { amount: money(mine.amountCents) })
					: isPayer
						? t('paidForOthers')
						: t('notInvolved');

	const payShare =
		impact.kind === 'owe' && mine && !offset && !waits && !pendingIds.has(mine.id)
			? mine
			: undefined;
	const picture = expensePicture(expense.description, expense.category);
	return (
		<li
			id={`expense-${expense.id}`}
			className={cn(
				'scroll-mt-24 [content-visibility:auto]',
				large ? '[contain-intrinsic-size:auto_13.75rem]' : '[contain-intrinsic-size:auto_4.625rem]',
			)}
		>
			<SwipeRow
				right={
					locked
						? undefined
						: payShare
							? {
									icon: CheckIcon,
									label: t('statusPaid'),
									onCommit: () => onAskSettle(expense, payShare),
								}
							: isPayer
								? {
										icon: PencilIcon,
										label: t('edit'),
										onCommit: () => onEdit(expense),
									}
								: undefined
				}
				left={
					!locked && canDeleteExpense(expense, currentMemberId)
						? {
								icon: TrashIcon,
								label: t('delete'),
								onCommit: () => onAskDelete(expense),
							}
						: undefined
				}
			>
				{large ? (
					<button
						type="button"
						aria-haspopup="dialog"
						onClick={() => onOpen(expense.id)}
						className="mx-5 my-1.5 flex w-[calc(100%-2.5rem)] rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
					>
						<span className="sr-only">{t('openDetails')}</span>
						<ExpensePoster
							expense={expense}
							payer={payer}
							lines={[waits ? t('waiting') : paidBy, note]}
							titleClassName="line-clamp-3"
							photoClassName="duration-500 ease-[cubic-bezier(0.25,1.35,0.5,1)] animate-in fade-in-0 zoom-in-75"
						/>
					</button>
				) : (
					<button
						type="button"
						aria-haspopup="dialog"
						onClick={() => onOpen(expense.id)}
						className={cn(LEDGER_ROW, highlighted && 'bg-lemon')}
					>
						<span
							className={cn(
								'relative shrink-0',
								fresh &&
									'delay-300 duration-500 ease-[cubic-bezier(0.25,1.6,0.5,1)] fill-mode-backwards motion-safe:animate-in zoom-in-0 spin-in-[-20deg]',
							)}
						>
							<span className="flex size-[56px] items-center justify-center">
								<ThingPhoto key={picture} thing={picture} box={62} />
							</span>
							<MemberAvatar
								name={payer}
								size={24}
								className="absolute -right-1.5 -bottom-1 ring-[2.5px] ring-background"
							/>
						</span>
						{/* Two lines and not two columns: the title gets the room the short amount leaves. */}
						<span className="flex min-w-0 flex-1 flex-col gap-0.5">
							<span className="flex flex-wrap items-baseline gap-x-3">
								<span className="sr-only">{t('openDetails')}</span>
								<span
									className={cn(
										'line-clamp-2 min-w-[min(100%,5rem)] flex-1 text-body font-semibold [overflow-wrap:anywhere]',
										wordBreaks(expense.description),
									)}
								>
									{expense.description}
								</span>
								<span className="ml-auto text-body font-semibold whitespace-nowrap">
									{money(expense.amountCents)}
								</span>
							</span>
							<span className="flex flex-wrap items-center gap-x-3 text-meta text-muted-foreground max-[350px]:gap-x-2 max-[350px]:text-xs">
								<span className="*:[svg]:inline *:[svg]:size-3.5 *:[svg]:align-[-0.15em]">
									{waits && <ClockIcon aria-hidden className="mr-1.5" />}
									{waits ? t('waiting') : paidBy}
									{expense.imageUrl && (
										<>
											<ReceiptIcon aria-hidden className="ml-1.5" />
											<span className="sr-only">{t('receipt')}</span>
										</>
									)}
								</span>
								<span className="ml-auto flex items-center gap-1 text-right">
									{impact.kind === 'settled' && (
										<CheckIcon aria-hidden strokeWidth={3} className="size-3.5 text-settled" />
									)}
									{note}
								</span>
							</span>
						</span>
					</button>
				)}
			</SwipeRow>
		</li>
	);
});
