import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import { wgLoadError } from '@/core/guards/load-errors';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { isNetworkError } from '@/core/http/error-codes';
import { hideStaleNetworkError } from '@/core/sync/collection-overlay';
import { useSyncedCollection } from '@/core/sync/use-synced-collection';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import type { ReminderHistoryItem } from '@/features/expenses/expense-types';
import { type ReminderRow, reminderRows } from '@/features/expenses/reminder-debts';
import { canSendReminder } from '@/features/expenses/reminders';
import { type Message, useMessage } from '@/shared/i18n/message';

interface ExpenseSplitDto {
	id: string;
	debtorMemberId: string;
	amountCents: number;
	settledAt: string | null;
}

interface ExpenseDto {
	id: string;
	paidByMemberId: string;
	currency: string;
	description: string;
	category: ExpenseCategory;
	occurredAt: string;
	splits: ExpenseSplitDto[];
}

const EXPENSES_LEAD: Message = { key: 'common.loadError.lead.expenses' };
const NO_EXPENSES: ExpenseDto[] = [];
const NO_PAYMENTS: ExpensePaymentInput[] = [];

/** Offline with the expenses on screen, the offline bar already says so. */
function expensesLoadError(
	error: { status: number; error: string },
	hasExpenses: boolean,
): Message | null {
	return hasExpenses && isNetworkError(error.error, error.status)
		? null
		: wgLoadError(EXPENSES_LEAD, error.status, error.error);
}

export function reminderKey(
	row: Pick<ReminderRow, 'currency' | 'debtorId' | 'creditorId'>,
): string {
	return `${row.currency}:${row.debtorId}:${row.creditorId}`;
}

/**
 * Reminders page: open debts derived from the expense list, the reminder history,
 * who may be reminded, and which reminder is offered as the primary action.
 */
export function useRemindersPage() {
	const { wg, members, identity, isAdmin } = useWg();
	const t = useMessage();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const {
		data: cachedExpenses,
		error: expensesReadError,
		refresh: refreshExpenses,
	} = useCachedFetch<{ expenses: ExpenseDto[]; payments?: ExpensePaymentInput[] }>(
		`/api/wg/${encodedShareCode}/expenses`,
		{ memberId: identity.memberId },
	);
	// The expenses are one document the balances derive from; the history list below is the
	// synced collection whose poll and mount load also refresh it.
	const loadAllRef = useRef<(silent: boolean) => Promise<void>>(async () => undefined);
	const hasExpensesRef = useRef(cachedExpenses !== undefined);
	const history = useSyncedCollection<{ reminders: ReminderHistoryItem[] }, ReminderHistoryItem>({
		url: `/api/wg/${encodedShareCode}/reminders`,
		memberId: identity.memberId,
		select: (data) => data.reminders,
		assemble: (items, current) => ({ ...current, reminders: items }),
		getId: (reminder) => reminder.id,
		describeError: (error) =>
			t(wgLoadError({ key: 'expenses-debts.page.loadError.reminders' }, error.status, error.error)),
		// Offline with the expenses or the history on screen, only the offline bar speaks.
		hideError: (error, context) =>
			hideStaleNetworkError(error, {
				...context,
				hasData: context.hasData || hasExpensesRef.current,
			}),
		reload: (reason) => void loadAllRef.current(reason !== 'mount'),
	});
	const { items: reminders } = history;
	const expenses = cachedExpenses?.expenses ?? NO_EXPENSES;
	const payments = cachedExpenses?.payments ?? NO_PAYMENTS;

	const [expensesSettled, setExpensesSettled] = useState(cachedExpenses !== undefined);
	const [expensesRefreshing, setExpensesRefreshing] = useState(false);
	const [expensesError, setExpensesError] = useState<Message | null>(null);
	// The skeleton shows only when the page opened without any cached list, until both reads settled.
	const [openedWithoutCache] = useState(cachedExpenses === undefined && history.data === undefined);
	const loading = openedWithoutCache && (!expensesSettled || history.initialLoading);
	const refreshing = expensesRefreshing || history.refreshing;
	const loadErrors = { expenses: expensesError, reminders: history.loadError };
	const expensesLoadFailed = expensesError !== null;
	const remindersLoadFailed = history.loadError !== null;
	/** The debt the resident looked at or reminded of last; it stays on top until they pick another. */
	const [pickedKey, setPickedKey] = useState<string | null>(null);
	// Server said 403 debtor_opted_out; the page has no data source for it, so remember it locally.
	const [optedOutIds, setOptedOutIds] = useState<ReadonlySet<string>>(() => new Set());
	const markOptedOut = useCallback((debtorId: string) => {
		setOptedOutIds((current) => new Set(current).add(debtorId));
	}, []);

	const loadHistory = history.load;
	const load = useCallback(
		async (initial: boolean): Promise<void> => {
			if (initial && !hasExpensesRef.current) setExpensesSettled(false);
			else setExpensesRefreshing(true);
			const [expensesRes] = await Promise.all([
				refreshExpenses(),
				loadHistory({ silent: !initial }),
			]);
			setExpensesError(
				expensesRes.ok ? null : expensesLoadError(expensesRes, hasExpensesRef.current),
			);
			setExpensesSettled(true);
			setExpensesRefreshing(false);
		},
		[loadHistory, refreshExpenses],
	);
	loadAllRef.current = (silent) => load(!silent);

	useEffect(() => {
		if (cachedExpenses) {
			hasExpensesRef.current = true;
			setExpensesError(null);
			setExpensesSettled(true);
		}
		if (expensesReadError)
			setExpensesError(expensesLoadError(expensesReadError, hasExpensesRef.current));
	}, [cachedExpenses, expensesReadError]);

	const memberName = useCallback(
		(id: string) => members.find((m) => m.id === id)?.name ?? '?',
		[members],
	);

	const rows = useMemo(
		() => reminderRows(expenses, members, payments),
		[expenses, payments, members],
	);

	function cooldownFor(debtorId: string, creditorId: string, currency: string) {
		return canSendReminder(
			debtorId,
			creditorId,
			reminders.map((r) => ({
				debtorMemberId: r.debtorMemberId,
				creditorMemberId: r.creditorMemberId,
				currency: r.currency,
				sentAt: r.sentAt,
			})),
			undefined,
			currency,
		);
	}

	// The API only lets the creditor (or the admin) remind, and only active debtors.
	const canRemind = (row: ReminderRow) =>
		(row.creditorId === identity.memberId || isAdmin) &&
		row.debtorId !== identity.memberId &&
		members.find((m) => m.id === row.debtorId)?.active !== false;
	const open = rows.filter(canRemind);
	// Without the history the cooldown is unknown, so no reminder is offered at all.
	const offered = remindersLoadFailed
		? []
		: open.filter(
				(row) =>
					!optedOutIds.has(row.debtorId) &&
					cooldownFor(row.debtorId, row.creditorId, row.currency).allowed,
			);
	const primaryReminder =
		open.find((row) => reminderKey(row) === pickedKey) ??
		offered.find((row) => row.creditorId === identity.memberId) ??
		offered[0] ??
		null;

	return {
		wg,
		members,
		identity,
		loading,
		refreshing,
		loadErrors,
		expensesLoadFailed,
		remindersLoadFailed,
		load,
		reminders,
		expenses,
		payments,
		setPickedKey,
		memberName,
		rows,
		remindable: open,
		cooldownFor,
		primaryReminder,
		optedOutIds,
		markOptedOut,
	};
}
