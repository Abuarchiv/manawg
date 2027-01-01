'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
	BellIcon,
	CashIcon,
	ImportIcon,
	MoreIcon,
	ReceiptIcon,
	SearchIcon,
} from '@/components/ui/icons';
import { Fold } from '@/components/wg/Fold';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
import type { ExpenseScope } from '@/features/expenses/expense-filter';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import type { Expense, ExpenseSplit } from '@/features/expenses/expense-types';
import { isUnsent } from '@/features/expenses/hooks/unsent-expense';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { usePreload } from '@/shared/lib/use-preload';
import { whenOnline } from '@/shared/lib/when-online';
import { ExpenseConfirmDialog } from './ExpenseConfirmDialog';
import { ExpenseRow } from './ExpenseRow';
import { type ExpenseQuestion, followShare } from './expense-question';
import { LedgerSearch } from './LedgerSearch';
import { type LedgerMonth, newestAndOlder } from './ledger-days';
import { hideBrokenPhoto } from './photo-place';

const loadDetail = () => import('./ExpenseDetailSheet').then((module) => module.ExpenseDetailSheet);
const ExpenseDetailSheet = dynamic(whenOnline(loadDetail), { ssr: false });

/** Heading above the ledger; it receives focus once a deleted row is gone. */
const EXPENSE_HISTORY_HEADING_ID = 'expense-history-heading';

/** Below this many expenses the list is short enough to scan without a filter. */
const FILTER_MIN_EXPENSES = 6;
/** More months than these come on request. */
const MONTHS_SHOWN = 6;
/** So few expenses of a month stay in sight. */
const FEW = 2;

interface ExpenseHistoryProps {
	expenses: readonly Expense[];
	shownCount: number;
	scope: ExpenseScope;
	onScopeChange: (scope: ExpenseScope) => void;
	category: ExpenseCategory | null;
	onCategoryChange: (category: ExpenseCategory | null) => void;
	query: string;
	onQueryChange: (query: string) => void;
	/** The search has the page to itself: no sum, no open payments, every match in sight. */
	filtering: boolean;
	onSearch: (open: boolean) => void;
	/** What the search found. */
	months: LedgerMonth[];
	hiddenCount: number;
	onShowMore: () => void;
	wgBaseHref: string;
	highlightedId: string | null;
	currentMemberId: string;
	pendingIds: ReadonlySet<string>;
	/** Expenses with an edit that has not reached the server yet. */
	waitingEditIds: ReadonlySet<string>;
	/** Open shares that other expenses and payments already balance out. */
	offsetShares: ReadonlySet<string>;
	payments: readonly ExpensePaymentInput[];
	/** An expense begun earlier, above the first one. */
	draft: ReactNode;
	memberIds: readonly string[];
	memberName: (id: string) => string;
	onDelete: (id: string) => void;
	onEdit: (expense: Expense) => void;
	onToggleSettle: (
		expenseId: string,
		split: ExpenseSplit,
		report?: (message: string) => void,
	) => void;
	/** Missing while no cash payment is recorded. */
	onOpenPayments: (() => void) | undefined;
}

/**
 * What was spent: the newest in sight, the rest behind its month. A tap opens the expense; search and
 * the rarer pages sit top right.
 */
export function ExpenseHistory({
	expenses,
	shownCount,
	scope,
	onScopeChange,
	category,
	onCategoryChange,
	query,
	onQueryChange,
	filtering,
	onSearch,
	months,
	hiddenCount,
	onShowMore,
	wgBaseHref,
	highlightedId,
	currentMemberId,
	pendingIds,
	waitingEditIds,
	offsetShares,
	payments,
	draft,
	memberIds,
	memberName,
	onDelete,
	onEdit,
	onToggleSettle,
	onOpenPayments,
}: ExpenseHistoryProps): React.ReactElement {
	usePreload(loadDetail);
	const t = useTranslations('expenses.history');
	const tCommon = useTranslations('common');
	const tStatement = useTranslations('statement.view');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { newest, older } = useMemo(() => newestAndOlder(expenses, { locale }), [expenses, locale]);
	const [allMonths, setAllMonths] = useState(false);
	// The search takes the months off the page; they come back as they were.
	const [openMonths, setOpenMonths] = useState<ReadonlySet<string>>(new Set());
	const [detail, setDetail] = useState<{ id: string; open: boolean } | null>(null);
	const [question, setQuestion] = useState<ExpenseQuestion | null>(null);
	const [shareError, setShareError] = useState<{ debtorMemberId: string; message: string } | null>(
		null,
	);
	const lastDetail = useRef<Expense | null>(null);
	const current = detail && expenses.find((expense) => expense.id === detail.id);
	// A deleted expense stays readable while its sheet slides out.
	if (current) lastDetail.current = current;
	const deletedRef = useRef(false);
	// Stable, because the rows are memoised: the open form re-renders this page on every key.
	const openDetail = useCallback((id: string) => {
		deletedRef.current = false;
		setShareError(null);
		setDetail({ id, open: true });
	}, []);
	const askDelete = useCallback((expense: Expense) => {
		deletedRef.current = false;
		setQuestion({ kind: 'delete', expense });
	}, []);
	const askSettle = useCallback((expense: Expense, split: ExpenseSplit) => {
		setShareError(null);
		setQuestion({ kind: 'settle', expense, split });
	}, []);
	// The row of a deleted expense is gone, so focus would otherwise fall to body.
	const finalFocus = () =>
		(deletedRef.current && document.getElementById(EXPENSE_HISTORY_HEADING_ID)) || true;

	const tools = (
		<div className="-mr-1.5 ml-auto flex shrink-0 gap-0.5">
			{expenses.length >= FILTER_MIN_EXPENSES && (
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label={t('searchAria')}
					onClick={() => onSearch(true)}
				>
					<SearchIcon aria-hidden />
				</Button>
			)}
			<DropdownMenu>
				<DropdownMenuTrigger
					render={<Button variant="ghost" size="icon" />}
					aria-label={t('moreAria')}
				>
					<MoreIcon aria-hidden />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-60 max-w-[calc(100vw-1rem)]">
					<DropdownMenuItem render={<Link href={`${wgBaseHref}/statement`} />}>
						<ReceiptIcon aria-hidden />
						{t('statement')}
					</DropdownMenuItem>
					{onOpenPayments && (
						<DropdownMenuItem onClick={onOpenPayments}>
							<CashIcon aria-hidden />
							{t('payments')}
						</DropdownMenuItem>
					)}
					<DropdownMenuItem render={<Link href={`${wgBaseHref}/reminders`} />}>
						<BellIcon aria-hidden />
						{t('reminders')}
					</DropdownMenuItem>
					<DropdownMenuItem render={<Link href={`${wgBaseHref}/import`} />}>
						<ImportIcon aria-hidden />
						{t('import')}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);

	const rows = (shown: readonly Expense[]) => (
		<ul
			className={cn(
				'-mx-5 flex flex-col',
				// With ?highlight=, use real row heights: otherwise the page grows after scrolling and the target slides under the nav.
				highlightedId && '[&>li]:[content-visibility:visible]',
			)}
		>
			{shown.map((expense) => (
				<ExpenseRow
					key={expense.id}
					expense={expense}
					pendingIds={pendingIds}
					memberName={memberName}
					currentMemberId={currentMemberId}
					highlighted={highlightedId === expense.id}
					waiting={waitingEditIds.has(expense.id)}
					offset={expense.splits.some(
						(split) => split.debtorMemberId === currentMemberId && offsetShares.has(split.id),
					)}
					onOpen={openDetail}
					onEdit={onEdit}
					onAskDelete={askDelete}
					onAskSettle={askSettle}
				/>
			))}
		</ul>
	);
	// A linked expense and what is still on its way stay in sight, however far back their month is.
	const wanted = (month: LedgerMonth) =>
		month.expenses.some(
			(expense) =>
				expense.id === highlightedId || waitingEditIds.has(expense.id) || isUnsent(expense),
		);
	const wantedMonth = older.findLastIndex(wanted);
	const shownMonths = allMonths ? older : older.slice(0, Math.max(MONTHS_SHOWN, wantedMonth + 1));

	return (
		<section
			className="flex flex-col gap-1.5"
			aria-label={t('regionAria')}
			onErrorCapture={hideBrokenPhoto}
		>
			{!filtering && <SoloInviteRow />}
			<div className={cn('flex min-h-11 flex-wrap items-center gap-2', filtering && 'sr-only')}>
				<h2 id={EXPENSE_HISTORY_HEADING_ID} tabIndex={-1} className="min-w-min flex-1 outline-none">
					{t('heading')}
				</h2>
				{!filtering && tools}
			</div>
			{filtering && (
				<LedgerSearch
					query={query}
					onQueryChange={onQueryChange}
					scope={scope}
					onScopeChange={onScopeChange}
					categories={EXPENSE_CATEGORIES.filter((code) =>
						expenses.some((expense) => expense.category === code),
					)}
					category={category}
					onCategoryChange={onCategoryChange}
					empty={shownCount === 0}
					onClose={() => onSearch(false)}
				/>
			)}
			{!filtering && draft}
			{filtering ? (
				<>
					{months.map((month) => (
						<section
							key={month.key}
							aria-label={message(month.label)}
							className="flex flex-col gap-1"
						>
							<h3 className="pt-2 text-body font-semibold text-muted-foreground">
								{message(month.label)}
							</h3>
							{rows(month.expenses)}
						</section>
					))}
					{hiddenCount > 0 && (
						<Button variant="secondary" size="lg" onClick={onShowMore}>
							{t('showMore', { count: String(hiddenCount) })}
						</Button>
					)}
				</>
			) : (
				<>
					{rows(newest)}
					{shownMonths.map((month) => (
						<Fold
							key={month.key}
							title={message(month.label)}
							// Of the month that begins above, only the rest is in here.
							aside={
								month.begun
									? tCommon('more', { count: month.expenses.length })
									: tStatement('count', { count: month.expenses.length })
							}
							folds={month.expenses.length > FEW}
							action={
								month.expenses.length > FEW &&
								month.key !== 'unknown' && (
									<Link
										href={`${wgBaseHref}/statement?month=${month.key}`}
										aria-label={`${t('statement')}, ${message(month.label)}`}
										className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-mr-3.5')}
									>
										{t('statement')}
									</Link>
								)
							}
							wanted={wanted(month)}
							{...(openMonths.has(month.key) && { open: true })}
							onOpenChange={(open) =>
								setOpenMonths((keys) => {
									const next = new Set(keys);
									if (open) next.add(month.key);
									else next.delete(month.key);
									return next;
								})
							}
						>
							{rows(month.expenses)}
						</Fold>
					))}
					{older.length > shownMonths.length && (
						<Button variant="secondary" size="lg" onClick={() => setAllMonths(true)}>
							{t('olderMonths')}
						</Button>
					)}
				</>
			)}
			{lastDetail.current && (
				<ExpenseDetailSheet
					expense={lastDetail.current}
					open={Boolean(detail?.open && current)}
					pendingIds={pendingIds}
					waiting={waitingEditIds.has(lastDetail.current.id)}
					offsetShares={offsetShares}
					shareError={shareError}
					memberIds={memberIds}
					memberName={memberName}
					currentMemberId={currentMemberId}
					finalFocus={finalFocus}
					onClose={() => setDetail((value) => value && { ...value, open: false })}
					onEdit={onEdit}
					onAskDelete={askDelete}
					onAskSettle={askSettle}
				/>
			)}
			<ExpenseConfirmDialog
				question={followShare(question, expenses)}
				payments={payments}
				memberName={memberName}
				currentMemberId={currentMemberId}
				finalFocus={finalFocus}
				onClose={() => setQuestion(null)}
				onDelete={(expense) => {
					deletedRef.current = true;
					setDetail((value) => value && { ...value, open: false });
					onDelete(expense.id);
				}}
				onToggleSettle={(expenseId, split) =>
					onToggleSettle(
						expenseId,
						split,
						detail?.open
							? (message) => setShareError({ debtorMemberId: split.debtorMemberId, message })
							: undefined,
					)
				}
			/>
		</section>
	);
}
