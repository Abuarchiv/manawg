'use client';

import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import type { ActionNotice } from '@/components/wg/ActionNoticeBanner';
import { useWg } from '@/components/wg/WgContextProvider';
import { refreshCachedFetch } from '@/core/hooks/use-cached-fetch';
import { usePendingSet } from '@/core/hooks/use-pending-set';
import { useStableCallback } from '@/core/hooks/use-stable-callback';
import { readOfflineQueue } from '@/core/offline/offline-client';
import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { ledgerMonths } from '@/features/expenses/components/ledger/ledger-days';
import { matchesLedgerQuery } from '@/features/expenses/components/ledger/ledger-search';
import { offsetShareIds } from '@/features/expenses/components/ledger/share-offset';
import {
	buildSettlementSummary,
	computeDirectDebts,
	computeNetBalances,
} from '@/features/expenses/debt-reduction';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { AMOUNT_MAX_EUROS, AMOUNT_MIN_EUROS } from '@/features/expenses/expense-constants';
import { EDITED_EXPENSE_DELETED } from '@/features/expenses/expense-errors';
import { type ExpenseScope, filterExpenses } from '@/features/expenses/expense-filter';
import { expenseFormTitle } from '@/features/expenses/expense-form-mode';
import {
	payerOptions,
	settledSharesChangedByEdit,
	splitCandidates,
} from '@/features/expenses/expense-split-input';
import { useClearDeepLinkOnClose } from '@/features/expenses/hooks/use-clear-deep-link';
import { useExpenseForm } from '@/features/expenses/hooks/use-expense-form';
import { HANDED_PARAM, takeHanded } from '@/shared/lib/handed-prefill';
import { useNewParam } from '@/shared/lib/use-new-param';
import type { ActionNotifier, ExpensePageContext } from './expense-page-context';
import { isUnsent } from './unsent-expense';
import { useExpenseFormSupport } from './use-expense-form-support';
import { useExpenseRowActions } from './use-expense-row-actions';
import { useExpenseSubmit } from './use-expense-submit';
import { useExpensesData } from './use-expenses-data';
import { useRecurringExpenseActions } from './use-recurring-expense-actions';

/** Entries per page in the history; balances and export still use all entries. */
const EXPENSE_RENDER_PAGE = 60;
/** The recurring-expense preview shows at most this many templates unless the filter is active. */
const RECURRING_PREVIEW_LIMIT = 4;

/** Delay before scrolling to a deep-linked row, so the list has laid out first. */
const SCROLL_SETTLE_MS = 80;

/** Expenses page: loads data, keeps form and mutations together and provides the display derivations. */
export function useExpensesPage() {
	const { wg, members, identity, isAdmin } = useWg();
	const locale = useLocale();
	const tCategories = useTranslations('expenses.categories');
	const toast = useToast();
	const searchParams = useSearchParams();
	const highlightedId = searchParams.get('highlight');
	const openNewExpense = searchParams.get('new') === '1';
	const recurringId = searchParams.get('recurring');
	const recurringFilterActive = searchParams.get('filter') === 'recurring';

	const [actionNotice, setActionNotice] = useState<ActionNotice | null>(null);
	const notify: ActionNotifier = {
		error: (message) => {
			// The banner sits above the list, out of view for a row action further down: only the
			// open form shows an error in place.
			setActionNotice(message && form.showForm ? { message, tone: 'error' } : null);
			if (message && !form.showForm) toast.error(message);
		},
		warning: (message) => setActionNotice({ message, tone: 'warning' }),
		// Success as a floating toast: an in-flow banner would stay, reappear in the next form and push the page.
		success: (message) => toast.success(message),
	};
	const rowPending = usePendingSet();

	const data = useExpensesData({
		shareCode: wg.shareCode,
		memberId: identity.memberId,
		setActionNotice,
	});
	const { expenses, recurringExpenses } = data;
	// Ending a request also drops its optimistic row from the sync overlay.
	const { end: endRowPending } = rowPending;
	const overlay = data.optimisticExpenses;
	const endPending = useCallback(
		(id: string) => {
			endRowPending(id);
			overlay.delete(id);
		},
		[endRowPending, overlay],
	);
	const pending = { ...rowPending, end: endPending };

	// Text reused from a post or a message does not come in the address.
	const [handed, setHanded] = useState<{ desc: string; amount: string | null } | null>(null);
	useNewParam(() => {
		const next = takeHanded('expense');
		if (next) setHanded(next);
	}, HANDED_PARAM);

	// Everything the form itself edits, plus its localStorage draft.
	const form = useExpenseForm({
		shareCode: wg.shareCode,
		members,
		identityMemberId: identity.memberId,
		prefill: {
			description: handed?.desc ?? searchParams.get('desc'),
			amount: handed?.amount ?? searchParams.get('amount'),
			paidBy: searchParams.get('paidBy'),
			category: searchParams.get('category'),
			categoryHint: searchParams.get('categoryHint'),
		},
		recurringId,
		expenses,
		recurringExpenses,
	});

	const ctx: ExpensePageContext = {
		wg,
		identity,
		members,
		toast,
		notify,
		pending,
		expenses,
		recurringExpenses,
		optimisticExpenses: data.optimisticExpenses,
		updateExpenses: data.updateExpenses,
		updateRecurringExpenses: data.updateRecurringExpenses,
		reload: async () => {
			await data.load(false, true);
			// The "due" badge on the recurring tab in the finance sub-nav reads the dashboard cache,
			// which otherwise only refreshes on focus.
			void refreshCachedFetch(`/api/wg/${encodeURIComponent(wg.shareCode)}/dashboard`, {
				memberId: identity.memberId,
			});
		},
		refreshQueuedCount: data.refreshQueuedCount,
	};
	const support = useExpenseFormSupport(ctx, form);
	const recurring = useRecurringExpenseActions(ctx, form, support);
	const expenseSubmit = useExpenseSubmit(ctx, form, support, recurring);
	const rowActions = useExpenseRowActions(ctx);

	const startNew = useStableCallback(form.startNew);
	const { draftHydrated } = form;
	useEffect(() => {
		if (openNewExpense && draftHydrated) startNew();
	}, [openNewExpense, draftHydrated, startNew]);

	useClearDeepLinkOnClose(form.showForm);

	const expenseCount = expenses.length;
	useEffect(() => {
		if (!highlightedId || expenseCount === 0) return;
		const timerId = window.setTimeout(() => {
			document.getElementById(`expense-${highlightedId}`)?.scrollIntoView({
				block: 'center',
			});
		}, SCROLL_SETTLE_MS);
		return () => window.clearTimeout(timerId);
	}, [highlightedId, expenseCount]);

	useEffect(() => {
		if (!recurringFilterActive && !recurringId) return;
		const timerId = window.setTimeout(() => {
			document.getElementById('recurring-expenses')?.scrollIntoView({
				block: 'start',
			});
		}, SCROLL_SETTLE_MS);
		return () => window.clearTimeout(timerId);
	}, [recurringFilterActive, recurringId]);

	function memberName(id: string): string {
		return members.find((m) => m.id === id)?.name ?? '?';
	}

	const stableDelete = useStableCallback(rowActions.deleteExpense);
	const stableEdit = useStableCallback(form.startEdit);
	const stableToggleSettle = useStableCallback(rowActions.toggleSettle);
	const stableMemberName = useStableCallback(memberName);

	// History by month; the API returns newest first.
	// Render only the newest entries (balances still use all); the "show more" button loads more.
	const [visibleLimit, setVisibleLimit] = useState(EXPENSE_RENDER_PAGE);
	const [scope, setScope] = useState<ExpenseScope>('all');
	const [category, setCategory] = useState<ExpenseCategory | null>(null);
	const [query, setQuery] = useState('');
	const shownExpenses = useMemo(
		() =>
			filterExpenses(expenses, scope, identity.memberId).filter(
				(expense) =>
					(category === null || expense.category === category) &&
					matchesLedgerQuery(expense, query, stableMemberName, tCategories),
			),
		[expenses, scope, category, identity.memberId, query, stableMemberName, tCategories],
	);
	const highlightIndex = highlightedId
		? shownExpenses.findIndex((e) => e.id === highlightedId)
		: -1;
	const renderLimit = Math.max(visibleLimit, highlightIndex + 1);
	const { payments } = data;
	const months = useMemo(
		() => ledgerMonths(shownExpenses.slice(0, renderLimit), { locale }),
		[shownExpenses, renderLimit, locale],
	);
	const balanceMembers = useMemo(
		() =>
			members.map((member) => ({ id: member.id, name: member.name, color: member.color ?? null })),
		[members],
	);
	const directDebts = useMemo(
		() => computeDirectDebts(expenses, balanceMembers, payments),
		[expenses, balanceMembers, payments],
	);
	const memberBalances = useMemo(
		() =>
			computeNetBalances(expenses, balanceMembers, payments).map(({ cents, ...member }) => ({
				...member,
				balanceCents: cents,
				active: members.find((m) => m.id === member.memberId)?.active !== false,
			})),
		[expenses, balanceMembers, payments, members],
	);
	const settlementSummary = useMemo(
		() => buildSettlementSummary(expenses, balanceMembers, payments),
		[expenses, balanceMembers, payments],
	);
	// Nothing is balanced out before the server has the expense.
	const offsetShares = useMemo(
		() =>
			offsetShareIds(
				expenses.filter((expense) => !isUnsent(expense)),
				memberBalances,
			),
		[expenses, memberBalances],
	);
	const { queuedCount } = data;
	/** Expenses with an edit that still waits for a connection. */
	// biome-ignore lint/correctness/useExhaustiveDependencies: the count tells that the queue changed
	const waitingEditIds = useMemo(
		() =>
			new Set(
				readOfflineQueue().flatMap(({ type, payload }) =>
					type === 'expense.update' ? [String(payload.expenseId)] : [],
				),
			),
		[queuedCount, expenses],
	);

	const selectedRecurringExpense = useMemo(
		() => recurringExpenses.find((item) => item.id === recurringId) ?? null,
		[recurringExpenses, recurringId],
	);
	const visibleRecurringExpenses = useMemo(() => {
		if (recurringFilterActive) return recurringExpenses;
		const firstItems = recurringExpenses.slice(0, RECURRING_PREVIEW_LIMIT);
		if (
			!selectedRecurringExpense ||
			firstItems.some((item) => item.id === selectedRecurringExpense.id)
		) {
			return firstItems;
		}
		return [selectedRecurringExpense, ...firstItems].slice(0, RECURRING_PREVIEW_LIMIT);
	}, [recurringExpenses, recurringFilterActive, selectedRecurringExpense]);

	const previewAmount = parseEuroAmount(form.amountStr, locale);
	const splitPreview =
		previewAmount !== null && previewAmount >= AMOUNT_MIN_EUROS && previewAmount <= AMOUNT_MAX_EUROS
			? support.buildSplits(eurosToCents(previewAmount))
			: null;
	const editedExpense = form.editingExpense
		? expenses.find((expense) => expense.id === form.editingExpense?.id)
		: undefined;
	const changedSettledShares =
		editedExpense && splitPreview?.ok
			? settledSharesChangedByEdit(
					editedExpense.splits,
					splitPreview.splits,
					editedExpense.paidByMemberId,
				)
			: [];
	const formCurrency = form.editingExpense
		? (expenses.find((expense) => expense.id === form.editingExpense?.id)?.currency ??
			form.editingExpense.currency ??
			'EUR')
		: (form.editingRecurringExpense?.currency ?? 'EUR');

	const isEditingQueuedRecurring = form.queueEditType === 'recurring.create';
	const isEditingQueuedExpense = form.queueEditType === 'expense.create';
	const formTitle = expenseFormTitle({
		editingRecurringExpense: form.editingRecurringExpense,
		isEditingQueuedRecurring,
		isEditingQueuedExpense,
		isEditingExpense: form.editingExpense !== null,
	});
	const saving = expenseSubmit.submitting || recurring.savingRecurringTemplate;

	/** After an edit conflict, decide against the fresh server version. */
	async function resolveConflict(choice: 'server' | 'draft'): Promise<void> {
		const editedId = form.editingExpense?.id;
		const fresh = await data.load(false, true);
		if (!fresh || !editedId) {
			form.setFormError({ key: 'expenses-form.notices.reloadFailed' });
			return;
		}
		const serverExpense = fresh.find((expense) => expense.id === editedId);
		if (!serverExpense) {
			form.setConflictExpenseId(null);
			form.setFormError(EDITED_EXPENSE_DELETED);
			return;
		}
		if (choice === 'server') {
			form.startEdit(serverExpense);
			return;
		}
		form.rebaseEdit(serverExpense.updatedAt);
		form.setConflictExpenseId(null);
		form.setFormError(null);
	}

	function clearPendingCreateRequests(): void {
		expenseSubmit.forgetPendingRequest();
		recurring.forgetPendingRequest();
	}

	return {
		wg,
		members,
		identity,
		isAdmin,
		wgBaseHref: `/wg/${encodeURIComponent(wg.shareCode)}`,
		highlightedId,
		recurringId,
		recurringFilterActive,
		data,
		form,
		support,
		recurring,
		submit: expenseSubmit,
		actionNotice,
		notify,
		pending,
		showSkeleton: data.initialLoading && expenses.length === 0,
		months,
		hiddenExpenseCount: Math.max(0, shownExpenses.length - renderLimit),
		shownExpenseCount: shownExpenses.length,
		scope,
		setScope,
		category,
		setCategory,
		query,
		setQuery,
		offsetShares,
		waitingEditIds,
		showMoreExpenses: () => setVisibleLimit(renderLimit + EXPENSE_RENDER_PAGE),
		directDebts,
		memberBalances,
		settlementSummary,
		visibleRecurringExpenses,
		hiddenRecurringCount: recurringExpenses.length - visibleRecurringExpenses.length,
		selectablePayers: payerOptions(members, form.paidByMemberId),
		// A member who moved out drops out of every picker, while the
		// full `members` list stays in use for name/colour/balance lookups so the
		// history keeps resolving. See expense-split-input.ts for the cases where a
		// moved-out member has to be offered anyway.
		selectableSplitMembers: splitCandidates(members, form.splitMode, form.manualSplits),
		splitPreview,
		changedSettledShares,
		formCurrency,
		formTitle,
		saving,
		isEditingQueuedRecurring,
		resolveConflict,
		clearPendingCreateRequests,
		memberName,
		stable: {
			deleteExpense: stableDelete,
			edit: stableEdit,
			toggleSettle: stableToggleSettle,
			memberName: stableMemberName,
		},
	};
}
