'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CheckIcon, ClockIcon, MoreIcon, TrashIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { leaveLineForChat } from '@/core/offline/chat-handoff';
import { isPendingImageToken } from '@/core/offline/offline-images';
import { formatMoney } from '@/core/utils/money';
import { formatShortDate, formatTimeFull, parseValidDate } from '@/core/utils/time';
import type { Expense, ExpenseSplit } from '@/features/expenses/expense-types';
import { isUnsent } from '@/features/expenses/hooks/unsent-expense';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { ExpensePoster } from './ExpensePoster';
import { canDeleteExpense, isLocked } from './ExpenseRow';
import { expensePicture } from './expense-picture';
import { dayLabel } from './ledger-days';
import { meFirst } from './people-order';

const EDITED_AFTER_MS = 60_000;
const NOTE = 'text-meta text-muted-foreground';

/** An edit shows only when it came clearly after creation; a fresh row has both stamps equal. */
function wasEdited({ createdAt, updatedAt }: Pick<Expense, 'createdAt' | 'updatedAt'>): boolean {
	return Date.parse(updatedAt) - Date.parse(createdAt) > EDITED_AFTER_MS;
}

/** Everything about one expense: who paid, who carries what, and the actions for it. */
export function ExpenseDetailSheet({
	expense,
	open,
	pendingIds,
	waiting,
	offsetShares,
	shareError,
	memberIds,
	memberName,
	currentMemberId,
	finalFocus,
	onClose,
	onEdit,
	onAskDelete,
	onAskSettle,
}: {
	/** Stays set while the sheet slides out. */
	expense: Expense;
	open: boolean;
	pendingIds: ReadonlySet<string>;
	/** An edit of it has not reached the server yet. */
	waiting: boolean;
	/** Open shares that other expenses and payments already balance out. */
	offsetShares: ReadonlySet<string>;
	/** Why the share of a person could not be changed just now; an edit gives the shares new ids. */
	shareError: { debtorMemberId: string; message: string } | null;
	/** The order people appear in. */
	memberIds: readonly string[];
	memberName: (id: string) => string;
	currentMemberId: string;
	finalFocus: () => HTMLElement | boolean;
	onClose: () => void;
	onEdit: (expense: Expense) => void;
	onAskDelete: (expense: Expense) => void;
	onAskSettle: (expense: Expense, split: ExpenseSplit) => void;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses.row');
	const tCommon = useTranslations('common');
	const tCategories = useTranslations('expenses.categories');
	const message = useMessage();
	const popupRef = useRef<HTMLDivElement>(null);
	const { wg } = useWg();
	const locked = isLocked(expense, pendingIds);
	const isPayer = expense.paidByMemberId === currentMemberId;
	const payer = memberName(expense.paidByMemberId);
	const canDelete = canDeleteExpense(expense, currentMemberId);
	const date = parseValidDate(expense.occurredAt);
	const myOpenShare = isPayer
		? undefined
		: expense.splits.find(
				(split) =>
					split.debtorMemberId === currentMemberId &&
					split.amountCents > 0 &&
					split.settledAt === null &&
					!offsetShares.has(split.id),
			);
	const waits = waiting || (isUnsent(expense) && !pendingIds.has(expense.id));
	// Nobody to ask about an own expense that nobody else shares.
	const canAsk =
		!isPayer || expense.splits.some((split) => split.debtorMemberId !== currentMemberId);
	const primary = isPayer || Boolean(myOpenShare && !waits);
	const { id } = expense;
	const posterRef = useCallback(
		(poster: HTMLSpanElement | null) =>
			flyPhoto(
				document.getElementById(`expense-${id}`)?.querySelector('img'),
				poster?.querySelector('img'),
				poster,
			),
		[id],
	);
	const splits = meFirst(
		expense.splits,
		(split) => split.debtorMemberId,
		memberIds,
		currentMemberId,
	);
	const owed = splits.filter(
		(split) => split.debtorMemberId !== expense.paidByMemberId && split.amountCents > 0,
	);
	const allOffset = owed.length > 1 && owed.every(({ id: splitId }) => offsetShares.has(splitId));

	return (
		<Drawer open={open} onOpenChange={(next) => !next && onClose()}>
			<DrawerContent
				ref={popupRef}
				className="@container"
				initialFocus={popupRef}
				finalFocus={finalFocus}
			>
				<SheetBar
					title={t('sheetTitle')}
					action={
						canDelete && (
							<DropdownMenu>
								<DropdownMenuTrigger
									render={
										<Button
											variant="secondary"
											size="icon"
											aria-label={t('menuAria', { description: expense.description })}
											disabled={locked}
										/>
									}
								>
									<MoreIcon aria-hidden />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-56 max-w-(--available-width)">
									<DropdownMenuItem variant="destructive" onClick={() => onAskDelete(expense)}>
										<TrashIcon aria-hidden />
										{t('delete')}
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						)
					}
				/>
				{/* With large text the button would leave no room for the rest: all of it scrolls. */}
				<div className="-mt-3 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
					<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pt-3 pb-5 @max-[16rem]:flex-none @max-[16rem]:overflow-visible">
						<ExpensePoster
							payer={payer}
							thing={expensePicture(expense.description, expense.category, locale)}
							title={expense.description}
							cents={expense.amountCents}
							currency={expense.currency}
							fact={isPayer ? t('paidByYou') : t('paidBy', { name: payer })}
							ref={posterRef}
						/>

						{splits.length === 0 ? (
							<p className="text-sm text-muted-foreground">{t('noShares')}</p>
						) : (
							<ul aria-label={t('sharesAria')} className="flex flex-col">
								{splits.map((split) => (
									<ShareRow
										key={split.id}
										split={split}
										name={memberName(split.debtorMemberId)}
										isMe={split.debtorMemberId === currentMemberId}
										isPayerShare={split.debtorMemberId === expense.paidByMemberId}
										amount={formatMoney(split.amountCents, expense.currency, { locale })}
										status={
											split.debtorMemberId === expense.paidByMemberId
												? t('statusOwn')
												: split.amountCents === 0
													? t('statusNone')
													: split.settledAt !== null
														? t('statusPaid')
														: offsetShares.has(split.id)
															? !allOffset && t('statusOffset')
															: t('statusOpen')
										}
										// The server lets only the payer or the debtor of a share change its state. An open
										// share of my own has the button below instead.
										canSettle={
											!waits &&
											!offsetShares.has(split.id) &&
											(isPayer ||
												(split.debtorMemberId === currentMemberId && split.settledAt !== null))
										}
										error={
											shareError?.debtorMemberId === split.debtorMemberId
												? shareError.message
												: undefined
										}
										saving={pendingIds.has(split.id)}
										disabled={pendingIds.has(split.id) || locked}
										onAsk={() => onAskSettle(expense, split)}
									/>
								))}
								{allOffset && <li className={cn('pt-1', NOTE)}>{t('statusOffset')}</li>}
							</ul>
						)}

						<div className="flex flex-col">
							<DetailRow label={t('date')}>
								<span className="flex flex-col">
									<time
										dateTime={expense.occurredAt}
										title={formatTimeFull(expense.occurredAt, locale)}
									>
										{date
											? message(dayLabel(date, new Date(), locale))
											: message({ key: 'expenses.history.unknownDate' })}
									</time>
									{wasEdited(expense) && (
										<time
											dateTime={expense.updatedAt}
											className="text-meta font-normal text-muted-foreground"
										>
											{t('editedAt', {
												date: formatShortDate(expense.updatedAt, undefined, locale),
											})}
										</time>
									)}
								</span>
							</DetailRow>
							<DetailRow label={t('category')}>{tCategories(expense.category)}</DetailRow>
							{/* An offline receipt is still a local token without a URL to open. */}
							{expense.imageUrl && !isPendingImageToken(expense.imageUrl) && (
								<DetailRow label={t('receipt')}>
									<a
										href={expense.imageUrl}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={tCommon('opensInNewTab', { label: t('openReceipt') })}
										className="block overflow-hidden rounded-lg bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.97]"
									>
										{/* biome-ignore lint/performance/noImgElement: private storage URL, next/image cannot optimise it */}
										<img src={expense.imageUrl} alt="" className="h-16 w-24 object-cover" />
									</a>
								</DetailRow>
							)}
						</div>
						{!isPayer && <p className={NOTE}>{t('payerEdits', { name: payer })}</p>}
						{waits && (
							<p className="flex items-center gap-2 text-sm text-muted-foreground">
								<ClockIcon aria-hidden className="size-4 shrink-0" />
								{t(isUnsent(expense) ? 'pendingNote' : 'waiting')}
							</p>
						)}
					</div>
					{(primary || canAsk) && (
						<div className="flex shrink-0 flex-col gap-1 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
							{isPayer ? (
								<Button
									size="lg"
									disabled={locked}
									onClick={() => {
										onClose();
										onEdit(expense);
									}}
								>
									{t('edit')}
								</Button>
							) : (
								primary &&
								myOpenShare && (
									<Button
										size="lg"
										className="max-[350px]:px-3 @max-[16rem]:rounded-3xl"
										disabled={locked || pendingIds.has(myOpenShare.id)}
										onClick={() => onAskSettle(expense, myOpenShare)}
									>
										{t('payMyShare', {
											amount: formatMoney(myOpenShare.amountCents, expense.currency, {
												locale,
											}),
										})}
									</Button>
								)
							)}
							{canAsk && (
								<Button
									size="lg"
									variant={primary ? 'ghost' : 'secondary'}
									nativeButton={false}
									render={<Link href={`/wg/${encodeURIComponent(wg.shareCode)}/chat`} />}
									onClick={() =>
										leaveLineForChat(
											wg.shareCode,
											currentMemberId,
											t('askDraft', {
												description: expense.description,
												date: formatShortDate(expense.occurredAt, undefined, locale),
												amount: formatMoney(expense.amountCents, expense.currency, {
													locale,
												}),
											}),
										)
									}
								>
									{t('ask')}
								</Button>
							)}
						</div>
					)}
				</div>
			</DrawerContent>
		</Drawer>
	);
}

function ShareRow({
	split,
	name,
	isMe,
	isPayerShare,
	amount,
	status,
	canSettle,
	error,
	saving,
	disabled,
	onAsk,
}: {
	split: ExpenseSplit;
	name: string;
	isMe: boolean;
	isPayerShare: boolean;
	amount: string;
	/** Missing when all shares have the same and it stands once below them. */
	status: string | false;
	canSettle: boolean;
	/** Why it could not be changed just now. */
	error: string | undefined;
	saving: boolean;
	disabled: boolean;
	onAsk: () => void;
}) {
	const t = useTranslations('expenses.row');
	const settled = split.settledAt !== null;
	const who = isMe ? t('you') : name;
	return (
		<li className="flex min-h-13 flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
			<MemberAvatar name={name} size={40} />
			<span className="flex min-w-[min(100%,5rem)] flex-1 basis-20 flex-col">
				<span className="text-body font-semibold [overflow-wrap:anywhere]">{who}</span>
				{status && <span className="text-meta text-muted-foreground">{status}</span>}
			</span>
			<span className="ml-auto text-body font-semibold whitespace-nowrap">{amount}</span>
			{!isPayerShare && canSettle && split.amountCents > 0 && (
				<button
					type="button"
					tabIndex={0}
					onClick={onAsk}
					disabled={disabled}
					aria-label={t(settled ? 'markOpenAria' : 'markPaidAria', { name: who })}
					className={cn(
						"relative flex size-8 shrink-0 items-center justify-center rounded-full outline-none transition-colors duration-200 after:absolute after:-inset-1.5 after:content-[''] focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-90 motion-safe:transition-transform",
						settled ? 'bg-brand text-on-brand' : 'border-[1.5px] border-input',
					)}
				>
					{saving ? (
						<Spinner aria-hidden className="size-4" />
					) : (
						settled && (
							<CheckIcon
								aria-hidden
								strokeWidth={3}
								className="size-4.5 duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] animate-in zoom-in-0"
							/>
						)
					)}
				</button>
			)}
			{error && (
				<p role="alert" className="w-full text-sm font-medium text-pretty text-destructive-text">
					{error}
				</p>
			)}
		</li>
	);
}
