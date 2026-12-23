'use client';

import { CalendarDays, CreditCard, MoreHorizontal, Pause, Play, Sigma, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatEuroCents } from '@/core/utils/money';
import {
	CATEGORY_GROUNDS,
	expensePicture,
	wordBreaks,
} from '@/features/expenses/components/ledger/expense-picture';
import { meFirst } from '@/features/expenses/components/ledger/people-order';
import { POSTER_BOX, posterPhoto } from '@/features/expenses/components/ledger/photo-place';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import { BookingLeaf } from '@/features/expenses/components/recurring/BookingLeaf';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import {
	canManageRecurringTemplate,
	previewNextOccurrences,
} from '@/features/expenses/recurring-expenses';
import { recurringDay, recurringStatus } from '@/features/expenses/recurring-status';
import { cn } from '@/shared/lib/cn';

interface RecurringDetailSheetProps {
	open: boolean;
	recurringExpense: RecurringExpense;
	members: MemberOption[];
	pending: boolean;
	onClose: () => void;
	onEdit: () => void;
	onTogglePause: () => void;
	onDelete: () => void;
	/** Sheets and dialogs that open on top of this one. */
	children: ReactNode;
}

/** Everything about one fixed cost: next bookings, who pays, who owes which share, and its actions. */
export function RecurringDetailSheet({
	open,
	recurringExpense,
	members,
	pending,
	onClose,
	onEdit,
	onTogglePause,
	onDelete,
	children,
}: RecurringDetailSheetProps) {
	const t = useTranslations('expenses-recurring');
	const locale = useLocale();
	const { identity, isAdmin } = useWg();
	const { description, amountCents, currency, intervalMonths, nextDueAt, anchorAt } =
		recurringExpense;
	const money = (cents: number) => formatEuroCents(cents, currency, { locale });
	const status = recurringStatus(recurringExpense, members);
	const paused = status === 'paused' || status === 'pausedMovedOut';
	const canManage = canManageRecurringTemplate(recurringExpense, identity.memberId, isAdmin);
	const nameOf = (id: string) =>
		members.find((member) => member.id === id)?.name ?? t('row.unknownPayer');
	const labelOf = (id: string) => (id === identity.memberId ? t('row.you') : nameOf(id));
	const thing = expensePicture(description, recurringExpense.category);
	const splits = meFirst(
		recurringExpense.splits,
		(split) => split.debtorMemberId,
		members.map((member) => member.id),
		identity.memberId,
	);
	const bookings =
		status === 'next' || status === 'overdue'
			? previewNextOccurrences({ nextDueAt, intervalMonths, anchorAt }, 3)
			: [];
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next) onClose();
			}}
		>
			<DrawerContent>
				<SheetBar
					title={t('page.title')}
					action={
						canManage && (
							<DropdownMenu>
								<DropdownMenuTrigger
									render={
										<Button
											variant="secondary"
											size="icon"
											aria-busy={pending}
											aria-label={t('detail.more', { description })}
										/>
									}
								>
									{pending ? <Spinner aria-hidden /> : <MoreHorizontal aria-hidden />}
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-56 max-w-(--available-width)">
									<DropdownMenuItem disabled={pending} onClick={onTogglePause}>
										{paused ? <Play aria-hidden /> : <Pause aria-hidden />}
										{t(paused ? 'row.resume' : 'row.pause')}
									</DropdownMenuItem>
									<DropdownMenuItem variant="destructive" disabled={pending} onClick={onDelete}>
										<Trash2 aria-hidden />
										{t('deleteDialog.confirm')}
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						)
					}
				/>
				{/* The lines run out softly above the button, so it shows that there is more. */}
				<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain mask-b-from-[calc(100%-1rem)] px-5 pb-4">
					<div
						className={cn(
							'@container relative isolate flex min-h-52 shrink-0 flex-col justify-end gap-0.5 overflow-hidden rounded-3xl p-[min(1.25rem,6.25vw)]',
							CATEGORY_GROUNDS[recurringExpense.category],
						)}
					>
						<ThingPhoto
							key={thing}
							thing={thing}
							box={POSTER_BOX}
							className={cn(
								'thing-shadow absolute -z-10 [rotate:var(--tilt,0deg)] duration-500 ease-[cubic-bezier(0.25,1.35,0.5,1)] animate-in fade-in-0 slide-in-from-right-16',
								// Large text fills the lower half: the photo moves up beside the face.
								'@max-[12rem]:top-4! @max-[12rem]:right-4! @max-[12rem]:bottom-auto! @max-[12rem]:origin-top-right @max-[12rem]:scale-70 @max-[12rem]:[rotate:0deg]',
							)}
							style={posterPhoto(thing)}
						/>
						<MemberAvatar
							name={nameOf(recurringExpense.paidByMemberId)}
							size={44}
							className="mb-auto"
						/>
						<p
							className={cn(
								'mt-3 max-w-[min(100%,max(54%,9rem))] text-lg font-bold [overflow-wrap:anywhere]',
								wordBreaks(description),
							)}
						>
							{description}
						</p>
						<RollingAmount
							cents={amountCents}
							currency={currency}
							rem={2.75}
							className="max-w-[62%] max-[350px]:max-w-[54%]"
						/>
						<p className="text-sm font-medium">
							{paused ? t(`row.status.${status}`) : t('form.every', { months: intervalMonths })}
						</p>
					</div>
					{(status === 'pausedMovedOut' || status === 'notBooked') && (
						<p className="rounded-xl bg-lemon px-4 py-3 text-sm font-medium text-pretty">
							{t(status === 'notBooked' ? 'row.movedOutBlocked' : 'row.movedOutPaused')}
						</p>
					)}
					<div>
						<DetailRow icon={CreditCard} label={t('form.paidBy')}>
							<MemberAvatar name={nameOf(recurringExpense.paidByMemberId)} size={28} />
							<span className="min-w-0 break-words">
								{labelOf(recurringExpense.paidByMemberId)}
							</span>
						</DetailRow>
						{bookings.length > 0 && (
							<DetailRow icon={CalendarDays} label={t('detail.bookings')}>
								<span className="flex flex-wrap justify-end gap-1.5 font-normal">
									{bookings.map((date, index) => (
										<BookingLeaf
											key={date.toISOString()}
											iso={date.toISOString()}
											withYear={intervalMonths >= 12}
											className={cn(
												'max-[350px]:min-w-12',
												index === 0 && 'bg-yellow text-on-yellow',
											)}
										/>
									))}
								</span>
								<span className="sr-only">
									{bookings
										.map((date) => recurringDay(date.toISOString(), intervalMonths, locale))
										.join(', ')}
								</span>
							</DetailRow>
						)}
						{intervalMonths > 1 && !paused && (
							<DetailRow icon={Sigma} label={t('detail.perMonth')}>
								{money(Math.round(amountCents / intervalMonths))}
							</DetailRow>
						)}
					</div>
					<section aria-labelledby="recurring-shares">
						<h3 id="recurring-shares" className="pb-1 text-lg font-bold">
							{t('split.legend')}
						</h3>
						<ul className="flex flex-col">
							{splits.map((split) => (
								<li
									key={split.debtorMemberId}
									className="flex min-h-13 min-w-0 flex-wrap items-center gap-x-3 py-1"
								>
									<MemberAvatar name={nameOf(split.debtorMemberId)} size={40} />
									<span className="min-w-[min(100%,6rem)] flex-1 text-body font-semibold [overflow-wrap:anywhere]">
										{labelOf(split.debtorMemberId)}
									</span>
									<span className="ml-auto text-body font-semibold whitespace-nowrap">
										{money(split.amountCents)}
									</span>
								</li>
							))}
						</ul>
					</section>
					{!canManage && (
						<p className="pb-[var(--safe-area-bottom)] text-center text-meta text-pretty text-muted-foreground">
							{t('row.notAllowed')}
						</p>
					)}
				</div>
				{canManage && (
					<div className="shrink-0 px-5 pt-2 pb-[max(1.25rem,var(--safe-area-bottom))]">
						<Button
							size="lg"
							className="w-full"
							onClick={onEdit}
							disabled={pending}
							aria-label={t('row.editLabel', { description })}
						>
							{t('detail.edit')}
						</Button>
					</div>
				)}
				{children}
			</DrawerContent>
		</Drawer>
	);
}
