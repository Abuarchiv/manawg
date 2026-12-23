'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreIcon, PencilIcon, TrashIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import { parseTimestamp } from '@/core/utils/time';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import {
	canBookRecurringTemplate,
	canManageRecurringTemplate,
	getRecurringExpenseHref,
	wasRecurringExpenseAlreadyCreated,
} from '@/features/expenses/recurring-expenses';
import { recurringDay } from '@/features/expenses/recurring-status';
import { cn } from '@/shared/lib/cn';
import { expensePicture } from './expense-picture';

interface RecurringTemplateItemProps {
	item: RecurringExpense;
	shareCode: string;
	/** The template the page was opened for via `?recurring=`. */
	highlighted: boolean;
	/** A template action runs, for this template or any other. */
	pending: boolean;
	/** This template is being booked as an expense right now. */
	creating: boolean;
	memberName: (id: string) => string;
	currentMemberId: string;
	isAdmin: boolean;
	onCreate: (item: RecurringExpense) => void;
	onEdit: (item: RecurringExpense) => void;
	onRequestDelete: (item: RecurringExpense) => void;
}

/** One fixed cost in the ledger: what it is, when it is due and the button that records it. */
export function RecurringTemplateItem({
	item,
	shareCode,
	highlighted,
	pending,
	creating,
	memberName,
	currentMemberId,
	isAdmin,
	onCreate,
	onEdit,
	onRequestDelete,
}: RecurringTemplateItemProps) {
	const locale = useLocale();
	const t = useTranslations('expenses.recurring');
	const money = (cents: number) => formatEuroCents(cents, item.currency, { locale });
	const paused = Boolean(item.pausedAt);
	const alreadyCreated = !paused && wasRecurringExpenseAlreadyCreated(item);
	const nextDueAt = parseTimestamp(item.nextDueAt);
	const due = !paused && nextDueAt !== null && nextDueAt <= Date.now();
	const canManage = canManageRecurringTemplate(item, currentMemberId, isAdmin);
	// The server refuses a booking for someone else's payment without a share of one's own.
	const canBook = canBookRecurringTemplate(item, currentMemberId);
	const ownCents =
		item.splits.find((split) => split.debtorMemberId === currentMemberId)?.amountCents ?? 0;
	const payer = memberName(item.paidByMemberId);
	const hint = alreadyCreated
		? t('probablyBooked')
		: due && !canBook
			? t('onlyParticipants')
			: null;
	const menu =
		canManage || canBook ? (
			<DropdownMenu>
				<DropdownMenuTrigger
					render={<Button variant="ghost" size="icon" className="-mr-3 -ml-2" />}
					disabled={pending}
					aria-label={t('actionsAria', { description: item.description })}
				>
					<MoreIcon aria-hidden />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-52 max-w-[calc(100vw-2rem)]">
					<DropdownMenuGroup>
						{canManage && (
							<DropdownMenuItem
								onClick={() => onEdit(item)}
								disabled={pending}
								className="min-h-11"
								aria-label={t('editAria', { description: item.description })}
							>
								<PencilIcon aria-hidden />
								{t('edit')}
							</DropdownMenuItem>
						)}
						{canBook && (
							<DropdownMenuItem
								render={<Link href={getRecurringExpenseHref(shareCode, item.id)} />}
								disabled={pending || paused}
								className="min-h-11"
								aria-label={t('manualAria', { description: item.description })}
							>
								{t('manual')}
							</DropdownMenuItem>
						)}
						{canManage && (
							<DropdownMenuItem
								variant="destructive"
								onClick={() => onRequestDelete(item)}
								disabled={pending}
								className="min-h-11"
								aria-label={t('deleteAria', { description: item.description })}
							>
								<TrashIcon aria-hidden />
								{t('delete')}
							</DropdownMenuItem>
						)}
					</DropdownMenuGroup>
				</DropdownMenuContent>
			</DropdownMenu>
		) : null;
	return (
		<li
			id={`recurring-${item.id}`}
			className={cn(
				'flex min-h-15 min-w-0 scroll-mt-24 flex-wrap items-center gap-x-3 gap-y-2 py-1.5',
				highlighted && 'rounded-xl bg-lemon shadow-[0_0_0_0.375rem_var(--lemon)]',
			)}
		>
			<span className="relative flex size-15 shrink-0 items-center justify-center">
				<ThingPhoto
					thing={expensePicture(item.description, item.category)}
					box={60}
					className={cn(paused && 'opacity-55 grayscale')}
				/>
				<MemberAvatar
					name={payer}
					size={26}
					className="absolute -right-1 -bottom-0.5 ring-[2.5px] ring-background"
				/>
			</span>
			<span className="flex min-w-[min(100%,8.5rem)] flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
				<span className="flex min-w-[min(100%,7rem)] flex-1 flex-col gap-0.5">
					<span className="line-clamp-2 text-body font-semibold hyphens-auto [overflow-wrap:break-word]">
						{item.description}
					</span>
					<span className="text-meta text-muted-foreground">
						{paused
							? t('paused')
							: t('due', {
									payer: item.paidByMemberId === currentMemberId ? 'you' : 'other',
									name: payer,
									date: recurringDay(item.nextDueAt, item.intervalMonths, locale),
								})}
					</span>
					{hint && <span className="text-meta text-muted-foreground">{hint}</span>}
				</span>
				<span className="ml-auto flex flex-col items-end">
					<span className="text-body font-semibold whitespace-nowrap">
						{money(item.amountCents)}
					</span>
					{ownCents > 0 && (
						<span className="text-meta text-muted-foreground">
							{t('ownShare', { amount: money(ownCents) })}
						</span>
					)}
				</span>
			</span>
			{menu}
			{due && !alreadyCreated && canBook && (
				<Button
					className="ml-auto basis-[calc(100%-4.625rem)]"
					onClick={() => onCreate(item)}
					disabled={pending}
					aria-label={t('bookAria', { description: item.description })}
				>
					{creating && <Spinner data-icon="inline-start" aria-hidden />}
					{t('book')}
				</Button>
			)}
			{alreadyCreated && (
				<Link
					href={getRecurringExpenseHref(shareCode, item.id)}
					className={cn(
						buttonVariants({ variant: 'secondary' }),
						'ml-auto basis-[calc(100%-4.625rem)]',
						pending && 'pointer-events-none opacity-50',
					)}
					aria-disabled={pending || undefined}
					tabIndex={pending ? -1 : undefined}
					aria-label={t('reviewAria', { description: item.description })}
					onClick={(event) => {
						if (pending) event.preventDefault();
					}}
				>
					{t('review')}
				</Link>
			)}
		</li>
	);
}
