'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreIcon, PauseIcon, PlayIcon, TrashIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatMoney } from '@/core/utils/money';
import { ExpensePoster } from '@/features/expenses/components/ledger/ExpensePoster';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { meFirst } from '@/features/expenses/components/ledger/people-order';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import {
	canManageRecurringTemplate,
	previewNextOccurrences,
} from '@/features/expenses/recurring-expenses';
import { missingFromTemplate } from '@/features/expenses/recurring-missing';
import { recurringDay, recurringStatus } from '@/features/expenses/recurring-status';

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

/** Everything about one fixed cost: next booking, who pays, who owes which share, and its actions. */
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
	const format = useFormatter();
	const { wg, identity, isAdmin, members: housemates } = useWg();
	const { description, amountCents, currency, intervalMonths, nextDueAt, anchorAt } =
		recurringExpense;
	const money = (cents: number) => formatMoney(cents, currency, { locale });
	const status = recurringStatus(recurringExpense, members, wg.timeZone);
	const paused = status === 'paused' || status === 'pausedMovedOut';
	const canManage = canManageRecurringTemplate(recurringExpense, identity.memberId, isAdmin);
	const nameOf = (id: string) =>
		members.find((member) => member.id === id)?.name ?? t('row.unknownPayer');
	// Moved in after this was set up: say who can change that.
	const leftOut = missingFromTemplate(recurringExpense, housemates).includes(identity.memberId);
	const canAdd = housemates.filter(
		(member) =>
			member.active && (member.isAdmin || member.id === recurringExpense.createdByMemberId),
	);
	const labelOf = (id: string) => (id === identity.memberId ? t('row.you') : nameOf(id));
	const thing = expensePicture(description, recurringExpense.category, locale);
	const splits = meFirst(
		recurringExpense.splits,
		(split) => split.debtorMemberId,
		members.map((member) => member.id),
		identity.memberId,
	);
	const [booking] =
		status === 'next' || status === 'overdue'
			? previewNextOccurrences({ nextDueAt, intervalMonths, anchorAt }, 1)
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
									{pending ? <Spinner aria-hidden /> : <MoreIcon aria-hidden />}
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-56 max-w-(--available-width)">
									<DropdownMenuItem disabled={pending} onClick={onTogglePause}>
										{paused ? <PlayIcon aria-hidden /> : <PauseIcon aria-hidden />}
										{t(paused ? 'row.resume' : 'row.pause')}
									</DropdownMenuItem>
									<DropdownMenuItem variant="destructive" disabled={pending} onClick={onDelete}>
										<TrashIcon aria-hidden />
										{t('deleteDialog.confirm')}
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						)
					}
				/>
				{/* The lines run out softly above the button, so it shows that there is more. */}
				<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain mask-b-from-[calc(100%-1rem)] px-5 pb-4">
					<ExpensePoster
						payer={nameOf(recurringExpense.paidByMemberId)}
						thing={thing}
						title={description}
						cents={amountCents}
						currency={currency}
						fact={paused ? t(`row.status.${status}`) : t('form.every', { months: intervalMonths })}
					/>
					{(status === 'pausedMovedOut' || status === 'notBooked') && (
						<p className="rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-pretty">
							{t(status === 'notBooked' ? 'row.movedOutBlocked' : 'row.movedOutPaused')}
						</p>
					)}
					<div>
						<DetailRow label={t('form.paidBy')}>
							<MemberAvatar name={nameOf(recurringExpense.paidByMemberId)} size={32} />
							<span className="min-w-0 break-words">
								{labelOf(recurringExpense.paidByMemberId)}
							</span>
						</DetailRow>
						{booking && (
							<DetailRow label={t('detail.nextBooking')}>
								{recurringDay(booking.toISOString(), intervalMonths, wg.timeZone, locale)}
							</DetailRow>
						)}
						{intervalMonths > 1 && !paused && (
							<DetailRow label={t('detail.perMonth')}>
								{money(Math.round(amountCents / intervalMonths))}
							</DetailRow>
						)}
					</div>
					<section aria-labelledby="recurring-shares">
						<h3 id="recurring-shares" className="pb-1 text-body font-semibold">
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
							{leftOut && canAdd.length > 0
								? t('missing.you', {
										names: format.list(
											canAdd.map((member) => member.name),
											{ type: 'disjunction' },
										),
									})
								: t('row.notAllowed')}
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
