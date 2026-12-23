'use client';

import { CalendarDays, CreditCard, Sigma } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { ThingPhoto } from '@/components/ui/thing';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatEuroCents } from '@/core/utils/money';
import {
	CATEGORY_GROUNDS,
	expensePicture,
} from '@/features/expenses/components/ledger/expense-picture';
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
				<SheetBar title={t('page.title')} />
				<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pb-5">
					<div
						className={cn(
							'@container relative isolate flex min-h-52 shrink-0 flex-col justify-end gap-0.5 overflow-hidden rounded-3xl p-5',
							CATEGORY_GROUNDS[recurringExpense.category],
						)}
					>
						<ThingPhoto
							thing={expensePicture(description, recurringExpense.category)}
							box={188}
							className="thing-shadow absolute -top-4 -right-9 -z-10 origin-top-right duration-500 ease-[cubic-bezier(0.25,1.35,0.5,1)] animate-in fade-in-0 zoom-in-50 slide-in-from-left-24 @max-[19rem]:scale-75"
						/>
						<MemberAvatar
							name={nameOf(recurringExpense.paidByMemberId)}
							size={44}
							className="mb-auto"
						/>
						<p className="mt-3 max-w-[max(58%,9rem)] text-lg font-bold hyphens-auto [overflow-wrap:break-word]">
							{description}
						</p>
						<RollingAmount cents={amountCents} currency={currency} rem={3} />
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
								<span className="flex gap-1.5 font-normal">
									{bookings.map((date, index) => (
										<BookingLeaf
											key={date.toISOString()}
											iso={date.toISOString()}
											withYear={intervalMonths >= 12}
											className={cn(index === 0 && 'bg-yellow text-on-yellow')}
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
							{recurringExpense.splits.map((split) => (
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
					{canManage ? (
						<div className="flex flex-wrap gap-2">
							<Button
								variant="secondary"
								className="min-h-11 flex-1"
								onClick={() => {
									if (!pending) onTogglePause();
								}}
								// aria-disabled instead of disabled: otherwise the button loses focus while saving.
								aria-disabled={pending}
								aria-label={t(paused ? 'row.resumeLabel' : 'row.pauseLabel', { description })}
							>
								{paused ? t('row.resume') : t('row.pause')}
							</Button>
							<Button
								variant="destructive"
								className="min-h-11 flex-1"
								onClick={onDelete}
								disabled={pending}
								aria-label={t('row.deleteLabel', { description })}
							>
								{t('deleteDialog.confirm')}
							</Button>
						</div>
					) : (
						<p className="pb-[var(--safe-area-bottom)] text-center text-meta text-pretty text-muted-foreground">
							{t('row.notAllowed')}
						</p>
					)}
				</div>
				{canManage && (
					<div className="shrink-0 px-5 pt-3 pb-[max(1.25rem,var(--safe-area-bottom))]">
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
