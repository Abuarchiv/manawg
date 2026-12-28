import type { NotificationWarning } from '@/core/notifications/notification-warning';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { Message } from '@/shared/i18n/message';

/** One debtor's share of an amount, as sent to and returned by the API. */
export type ExpenseSplitShare = { debtorMemberId: string; amountCents: number };

export interface ExpenseSplit {
	id: string;
	debtorMemberId: string;
	amountCents: number;
	settledAt: string | null;
}

export interface Expense {
	id: string;
	paidByMemberId: string;
	/** Who wrote the description, where that is known; only the list carries it. */
	authorMemberId?: string | null;
	amountCents: number;
	currency: string;
	description: string;
	category: ExpenseCategory;
	imageUrl: string | null;
	occurredAt: string;
	createdAt: string;
	updatedAt: string;
	/** Set when a fixed cost booked it. */
	recurringExpenseId?: string | null;
	splits: ExpenseSplit[];
}

export interface RecurringExpense {
	id: string;
	description: string;
	category: ExpenseCategory;
	amountCents: number;
	currency: string;
	paidByMemberId: string;
	intervalMonths: number;
	nextDueAt: string;
	createdByMemberId?: string;
	/** Absent on pending offline rows. */
	createdAt?: string;
	lastCreatedAt: string | null;
	/** Row version for the optimistic edit check; absent on pending offline rows. */
	updatedAt?: string;
	/** Original cadence anchor; absent on pending offline rows. */
	anchorAt?: string;
	/** Paused templates are neither booked by the cron nor captured manually (API: recurring_paused). */
	pausedAt: string | null;
	splits: RecurringSplit[];
}

/** A template's share; `shares` is the weight of a "shares" split, absent otherwise. */
export type RecurringSplit = ExpenseSplitShare & { shares?: number | undefined };

export interface MemberOption {
	id: string;
	name: string;
	color: string | null;
	active: boolean;
}

export type ExpenseFormField = 'description' | 'amount' | 'date' | 'splits';
export type ExpenseFormFieldErrors = Partial<Record<ExpenseFormField, Message>>;

export interface ReminderHistoryItem {
	id: string;
	debtorMemberId: string;
	creditorMemberId: string;
	amountCents: number;
	currency: string;
	channel: string;
	sentAt: string;
	oldestDebtAgeDays: number;
}

export type ExpenseCreateResponse = {
	expense: Expense;
	warning: NotificationWarning;
	/** Set when the booking advanced its template; older servers and replays leave it out. */
	recurringExpense?: RecurringExpense;
};
