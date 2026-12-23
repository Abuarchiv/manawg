'use client';

import { useLocale, useTranslations } from 'next-intl';
import { PauseIcon, PlayIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatEuroCents } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import { canManageRecurringTemplate } from '@/features/expenses/recurring-expenses';
import { recurringDay, recurringStatus } from '@/features/expenses/recurring-status';
import { cn } from '@/shared/lib/cn';

interface RecurringRowProps {
	recurringExpense: RecurringExpense;
	members: MemberOption[];
	/** Something is being saved for this entry. */
	pending: boolean;
	onOpen: (recurringExpense: RecurringExpense) => void;
	onTogglePause: (recurringExpense: RecurringExpense) => void;
}

/** One fixed cost: its picture with the face of who pays, the day it is booked, the amount and the own share. */
export function RecurringRow({
	recurringExpense,
	members,
	pending,
	onOpen,
	onTogglePause,
}: RecurringRowProps) {
	const t = useTranslations('expenses-recurring');
	const locale = useLocale();
	const { identity, isAdmin } = useWg();
	const { description, currency, intervalMonths, nextDueAt, paidByMemberId } = recurringExpense;
	const money = (cents: number) => formatEuroCents(cents, currency, { locale });
	const status = recurringStatus(recurringExpense, members);
	const paused = status === 'paused' || status === 'pausedMovedOut';
	const wrong = status === 'overdue' || status === 'notBooked';
	const payerName = members.find((member) => member.id === paidByMemberId)?.name;
	const payer =
		paidByMemberId === identity.memberId ? t('row.you') : (payerName ?? t('row.unknownPayer'));
	const payerKey = paidByMemberId === identity.memberId ? 'you' : 'other';
	const day = recurringDay(nextDueAt, intervalMonths, locale);
	const ownCents =
		recurringExpense.splits.find((split) => split.debtorMemberId === identity.memberId)
			?.amountCents ?? 0;
	const toggle = canManageRecurringTemplate(recurringExpense, identity.memberId, isAdmin) &&
		!pending && {
			icon: paused ? PlayIcon : PauseIcon,
			label: t(paused ? 'row.resume' : 'row.pause'),
			onCommit: () => onTogglePause(recurringExpense),
			leaves: true,
		};
	return (
		<li className="@container">
			<SwipeRow
				right={paused && toggle ? toggle : undefined}
				left={!paused && toggle ? toggle : undefined}
			>
				<button
					type="button"
					onClick={() => onOpen(recurringExpense)}
					className="flex min-h-15 w-full min-w-0 items-center gap-3 @max-[11rem]:flex-wrap rounded-xl px-5 py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
				>
					<span
						aria-hidden
						className={cn(
							'relative flex size-[56px] shrink-0 items-center justify-center',
							paused && 'opacity-45',
						)}
					>
						<ThingPhoto thing={expensePicture(description, recurringExpense.category)} box={62} />
						<MemberAvatar
							name={payerName ?? payer}
							size={24}
							className="absolute -right-1.5 -bottom-1 ring-[2.5px] ring-background"
						/>
					</span>
					{/* Large text on a small phone: the words get the full width below the picture. */}
					<span className="flex min-w-0 flex-1 @max-[11rem]:basis-full flex-wrap items-center justify-between gap-x-3">
						<span className="flex min-w-[min(100%,4.5rem)] flex-1 flex-col gap-1">
							<span className="line-clamp-2 min-w-0 text-body font-semibold hyphens-auto [overflow-wrap:break-word]">
								<span className="sr-only">{t('row.openDetails')} </span>
								{description}
							</span>
							<span
								className={cn(
									'min-w-0 text-meta text-pretty text-muted-foreground',
									wrong && 'font-semibold text-destructive-text',
								)}
							>
								{[
									...(status === 'next'
										? [t('row.next', { day, payer: payerKey, name: payer })]
										: status === 'paused'
											? [payer]
											: [t(`row.status.${status}`, { payer, date: day })]),
									...(intervalMonths === 1 ? [] : [t('row.interval', { months: intervalMonths })]),
								].join(', ')}
							</span>
						</span>
						<span className="ml-auto flex flex-col items-end gap-1">
							<span className="text-body font-semibold whitespace-nowrap">
								{money(recurringExpense.amountCents)}
							</span>
							<span className="text-right text-meta text-muted-foreground">
								{ownCents > 0
									? t('row.ownShare', { amount: money(ownCents) })
									: t('row.withoutYou')}
							</span>
						</span>
					</span>
				</button>
			</SwipeRow>
		</li>
	);
}
