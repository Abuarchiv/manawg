'use client';

import { CalendarDays, Check, ReceiptText, Tag, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { isPendingImageToken } from '@/core/offline/offline-images';
import { formatEuroCents } from '@/core/utils/money';
import { formatShortDate, formatTimeFull, parseValidDate } from '@/core/utils/time';
import type { Expense, ExpenseSplit } from '@/features/expenses/expense-types';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { ExpensePoster } from './ExpensePoster';
import { canDeleteExpense, isLocked } from './ExpenseRow';
import { dayLabel } from './ledger-days';
import { meFirst } from './people-order';

const EDITED_AFTER_MS = 60_000;

/** An edit shows only when it came clearly after creation; a fresh row has both stamps equal. */
function wasEdited({ createdAt, updatedAt }: Pick<Expense, 'createdAt' | 'updatedAt'>): boolean {
	return Date.parse(updatedAt) - Date.parse(createdAt) > EDITED_AFTER_MS;
}

/** Everything about one expense: who paid, who carries what, and the actions for it. */
export function ExpenseDetailSheet({
	expense,
	open,
	pendingIds,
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
					split.settledAt === null,
			);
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
	const carried = splits.filter((split) => split.amountCents > 0);

	return (
		<Drawer open={open} onOpenChange={(next) => !next && onClose()}>
			<DrawerContent ref={popupRef} initialFocus={popupRef} finalFocus={finalFocus}>
				<SheetBar
					title={t('sheetTitle')}
					action={
						canDelete ? (
							<Button
								variant="secondary"
								size="icon"
								className="text-destructive"
								aria-label={t('delete')}
								disabled={locked}
								onClick={() => onAskDelete(expense)}
							>
								<Trash2 aria-hidden />
							</Button>
						) : undefined
					}
				/>
				<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pb-5">
					<ExpensePoster
						expense={expense}
						payer={payer}
						lines={[isPayer ? t('paidByYou') : t('paidBy', { name: payer })]}
						ref={posterRef}
					/>

					{carried.length > 1 && (
						<div aria-hidden className="flex h-3 shrink-0 gap-1">
							{carried.map((split) => (
								<span
									key={split.id}
									className="min-w-1.5 rounded-full"
									style={{
										flexGrow: split.amountCents,
										flexBasis: 0,
										background: memberTint(memberName(split.debtorMemberId)).backgroundColor,
									}}
								/>
							))}
						</div>
					)}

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
									amount={formatEuroCents(split.amountCents, expense.currency, { locale })}
									status={
										split.debtorMemberId === expense.paidByMemberId
											? t('statusOwn')
											: split.amountCents === 0
												? t('statusNone')
												: split.settledAt !== null
													? t('statusPaid')
													: isPayer
														? t('statusOpenToYou')
														: t('statusOpen')
									}
									// The server lets only the payer or the debtor of a share change its state. An open
									// share of my own has the button below instead.
									canSettle={
										isPayer ||
										(split.debtorMemberId === currentMemberId && split.settledAt !== null)
									}
									saving={pendingIds.has(split.id)}
									disabled={pendingIds.has(split.id) || locked}
									onAsk={() => onAskSettle(expense, split)}
								/>
							))}
						</ul>
					)}

					<div className="flex flex-col">
						<DetailRow icon={CalendarDays} label={t('date')}>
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
										{t('editedAt', { date: formatShortDate(expense.updatedAt, undefined, locale) })}
									</time>
								)}
							</span>
						</DetailRow>
						<DetailRow icon={Tag} label={t('category')}>
							{tCategories(expense.category)}
						</DetailRow>
						{/* An offline receipt is still a local token without a URL to open. */}
						{expense.imageUrl && !isPendingImageToken(expense.imageUrl) && (
							<DetailRow icon={ReceiptText} label={t('receipt')}>
								<a
									href={expense.imageUrl}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={tCommon('opensInNewTab', { label: t('openReceipt') })}
									className="block overflow-hidden rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.97]"
								>
									{/* biome-ignore lint/performance/noImgElement: private storage URL, next/image cannot optimise it */}
									<img src={expense.imageUrl} alt="" className="h-16 w-24 object-cover" />
								</a>
							</DetailRow>
						)}
					</div>
					{expense.id.startsWith('pending:') && (
						<p className="text-sm text-muted-foreground">{t('pendingNote')}</p>
					)}
				</div>
				{(isPayer || myOpenShare) && (
					<div className="flex shrink-0 flex-col px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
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
							myOpenShare && (
								<Button
									size="lg"
									className="max-[350px]:px-3"
									disabled={locked || pendingIds.has(myOpenShare.id)}
									onClick={() => onAskSettle(expense, myOpenShare)}
								>
									{t('payMyShare', {
										amount: formatEuroCents(myOpenShare.amountCents, expense.currency, { locale }),
									})}
								</Button>
							)
						)}
					</div>
				)}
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
	saving,
	disabled,
	onAsk,
}: {
	split: ExpenseSplit;
	name: string;
	isMe: boolean;
	isPayerShare: boolean;
	amount: string;
	status: string;
	canSettle: boolean;
	saving: boolean;
	disabled: boolean;
	onAsk: () => void;
}) {
	const t = useTranslations('expenses.row');
	const settled = split.settledAt !== null;
	const who = isMe ? t('you') : name;
	return (
		<li className="flex min-h-15 flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
			<MemberAvatar name={name} size={44} />
			<span className="flex min-w-[min(100%,6rem)] flex-1 flex-col">
				<span className="text-body font-semibold [overflow-wrap:anywhere]">{who}</span>
				<span className="text-meta text-muted-foreground">{status}</span>
			</span>
			<span className="ml-auto text-body font-semibold whitespace-nowrap">{amount}</span>
			{!isPayerShare && canSettle && split.amountCents > 0 && (
				<button
					type="button"
					onClick={onAsk}
					disabled={disabled}
					aria-label={t(settled ? 'markOpenAria' : 'markPaidAria', { name: who })}
					className={cn(
						"relative flex size-8 shrink-0 items-center justify-center rounded-full outline-none transition-colors duration-200 after:absolute after:-inset-1.5 after:content-[''] focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-90 motion-safe:transition-transform",
						settled ? 'bg-yellow text-on-yellow' : 'border-[1.5px] border-input',
					)}
				>
					{saving ? (
						<Spinner aria-hidden className="size-4" />
					) : (
						settled && (
							<Check
								aria-hidden
								strokeWidth={3}
								className="size-4.5 duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] animate-in zoom-in-0"
							/>
						)
					)}
				</button>
			)}
		</li>
	);
}
