'use client';

import { Pause, Play } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatEuroCents } from '@/core/utils/money';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import { canManageRecurringTemplate } from '@/features/expenses/recurring-expenses';
import { recurringDay, recurringStatus } from '@/features/expenses/recurring-status';
import { cn } from '@/shared/lib/cn';
import { BookingLeaf } from './BookingLeaf';

interface RecurringRowProps {
	recurringExpense: RecurringExpense;
	members: MemberOption[];
	/** Text colour of this entry's part in the bar above the list; paused entries have none. */
	tone?: string;
	/** Something is being saved for this entry. */
	pending: boolean;
	onOpen: (recurringExpense: RecurringExpense) => void;
	onTogglePause: (recurringExpense: RecurringExpense) => void;
}

/** One fixed cost: the day it is booked, who pays it, the amount and the member's own share. */
export function RecurringRow({
	recurringExpense,
	members,
	tone,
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
	const booked = status === 'next' || status === 'overdue';
	const payerName = members.find((member) => member.id === paidByMemberId)?.name;
	const payer =
		paidByMemberId === identity.memberId ? t('row.you') : (payerName ?? t('row.unknownPayer'));
	const day = recurringDay(nextDueAt, intervalMonths, locale);
	const ownCents =
		recurringExpense.splits.find((split) => split.debtorMemberId === identity.memberId)
			?.amountCents ?? 0;
	const toggle = canManageRecurringTemplate(recurringExpense, identity.memberId, isAdmin) &&
		!pending && {
			icon: paused ? Play : Pause,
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
					className="flex min-h-19 w-full min-w-0 items-center gap-3 @max-[11rem]:flex-wrap rounded-xl px-5 py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
				>
					<BookingLeaf iso={booked ? nextDueAt : null} withYear={intervalMonths >= 12} />
					{/* Large text on a small phone: the words get the full width below the day. */}
					<span className="flex min-w-0 flex-1 @max-[11rem]:basis-full flex-wrap items-center justify-between gap-x-3">
						<span className="flex min-w-[min(100%,4.5rem)] flex-1 flex-col gap-1">
							<span className="flex min-w-0 items-baseline gap-1.5">
								{tone && (
									<span
										aria-hidden
										className={cn('size-[11px] shrink-0 rounded-[4px] bg-current', tone)}
									/>
								)}
								<span className="line-clamp-2 min-w-0 text-body font-semibold hyphens-auto [overflow-wrap:break-word]">
									<span className="sr-only">{t('row.openDetails')} </span>
									{description}
								</span>
							</span>
							<span className="flex min-w-0 items-center gap-1.5 text-meta text-muted-foreground">
								<MemberAvatar name={payerName ?? payer} size={22} />
								<span
									className={cn(
										'min-w-0 text-pretty',
										wrong && 'font-semibold text-destructive-text',
									)}
								>
									{[
										status === 'next' || status === 'paused'
											? payer
											: t(`row.status.${status}`, { payer, date: day }),
										...(intervalMonths === 1
											? []
											: [t('row.interval', { months: intervalMonths })]),
									].join(', ')}
									{status === 'next' && <span className="sr-only">{`, ${day}`}</span>}
								</span>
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
