import 'server-only';
import { and, eq } from 'drizzle-orm';
import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { expenseSplits, expenses, recurringExpenses } from '@/core/db';
import { bodyCodec } from '@/core/db/idempotent-write';
import { isUniqueViolation } from '@/core/db/pg-errors';
import { assertPrivateImageCanBeAttached } from '@/core/db/private-image-deletions';
import { type DbTransaction, TransactionAbort } from '@/core/db/transaction';
import { badRequest, conflict, notFound } from '@/core/http/api-errors';
import type { NotificationDispatchWarning } from '@/core/notifications/notification-dispatch';
import { currencySchema } from '@/core/validators/currency';
import { imageUrlSchema } from '@/core/validators/image-url';
import { MAX_SPLITS } from '@/features/expenses/expense-constants';
import {
	expenseAmountSchema,
	expenseDescriptionSchema,
	expenseSplitSchema,
	occurredAtSchema,
} from '@/features/expenses/expense-schemas';
import { serializeRecurringExpense } from '@/features/expenses/recurring-expenses';
import { expenseCategorySchema } from '@/features/expenses/server/expense-category-schema';
import { findExpenseMemberIds, insertExpenseWithSplits } from '@/features/expenses/server/expenses';
import { advanceRecurringDue } from '@/features/expenses/server/recurring-booking';

/** `recurringExpense` is the template the booking advanced, so the client needs no follow-up PATCH. */
export type ExpenseCreateResponseBody = {
	expense: unknown;
	warning: NotificationDispatchWarning;
	recurringExpense?: unknown;
};
type ExpenseRow = typeof expenses.$inferSelect;
type RecurringTemplate = typeof recurringExpenses.$inferSelect;
type Split = { debtorMemberId: string; amountCents: number };

export const expenseCreateCodec = bodyCodec(
	(body): body is ExpenseCreateResponseBody =>
		body !== null && typeof body === 'object' && 'expense' in body,
);

export const createExpenseSchema = z
	.object({
		paidByMemberId: z.string().uuid().optional(),
		amountCents: expenseAmountSchema,
		/** Omitted: the booked template's currency, else the flat's. */
		currency: currencySchema.optional(),
		description: expenseDescriptionSchema,
		category: expenseCategorySchema,
		imageUrl: imageUrlSchema,
		occurredAt: occurredAtSchema.optional(),
		recurringExpenseId: z.string().uuid().optional(),
		expectedRecurringNextDueAt: z.string().datetime({ offset: true }).optional(),
		expectedRecurringUpdatedAt: z.string().datetime({ offset: true }).optional(),
		splits: z.array(expenseSplitSchema).min(1).max(MAX_SPLITS),
	})
	.superRefine((value, ctx) => {
		// Structural shape alone would accept splits whose total does not match the expense.
		// validateSplits stays the source of truth for duplicates and invalid amounts, but the
		// schema itself refuses a money mismatch and reports the code the runtime check returns.
		const sum = value.splits.reduce((total, split) => total + split.amountCents, 0);
		if (sum !== value.amountCents) {
			ctx.addIssue({
				code: 'custom',
				message: 'splits_sum_mismatch',
				path: ['splits'],
			});
		}
	});

/** Request field codes, checked in this order; the sum check reports its own code. */
export const EXPENSE_CREATE_FIELD_ERRORS = {
	amountCents: 'amount_invalid',
	description: 'description_invalid',
	category: 'category_invalid',
	paidByMemberId: 'member_id_invalid',
	currency: 'currency_invalid',
	imageUrl: 'image_invalid',
	occurredAt: 'occurred_at_invalid',
	recurringExpenseId: 'recurring_expense_invalid',
	expectedRecurringNextDueAt: 'recurring_due_at_invalid',
	expectedRecurringUpdatedAt: 'recurring_updated_at_invalid',
	splits: (messages: string[]) =>
		messages[0] === 'splits_sum_mismatch' ? 'splits_sum_mismatch' : 'splits_invalid',
} as const;

export interface ExpenseCreateInput {
	wgId: string;
	paidByMemberId: string;
	amountCents: number;
	currency?: string | undefined;
	/** What a new entry without a currency is in. */
	flatCurrency: string;
	description: string;
	category: string;
	imageUrl: string | null;
	occurredAt: Date;
	splits: Split[];
	/**
	 * A booking of a recurring template's due charge. `expectedUpdatedAt` is the template version
	 * the client built the booking from; a booking without it is not version-checked.
	 */
	recurring?: { id: string; expectedDueAt: Date; expectedUpdatedAt?: Date };
}

/**
 * What the route does after commit: side effects for a new expense (and the audit of the
 * template its booking advanced), nothing for a replay.
 */
type ExpenseCreateContext =
	| { created: ExpenseRow; advanced: RecurringTemplate | null }
	| { existing: true };

async function findRecurringExpense(
	tx: DbTransaction,
	wgId: string,
	recurring: { id: string; expectedDueAt: Date },
) {
	const [expense] = await tx
		.select()
		.from(expenses)
		.where(
			and(
				eq(expenses.wgId, wgId),
				eq(expenses.recurringExpenseId, recurring.id),
				eq(expenses.recurringDueAt, recurring.expectedDueAt),
			),
		)
		.limit(1);
	if (!expense) return null;
	const splits = await tx
		.select()
		.from(expenseSplits)
		.where(eq(expenseSplits.expenseId, expense.id));
	return { ...expense, splits };
}

interface ExpenseCreateOutcome {
	status: number;
	body: ExpenseCreateResponseBody;
	context: ExpenseCreateContext;
}

function existingOutcome(expense: unknown): ExpenseCreateOutcome {
	return { status: 200, body: { expense, warning: null }, context: { existing: true } };
}

/**
 * Insert the expense and its splits. A booked recurring charge is written once per due date:
 * an existing booking answers instead, and the template must still be due, unpaused and
 * locked for the rest of the transaction. The booking moves the template on to its next due
 * date in the same transaction, so a lost follow-up request cannot leave the charge due.
 */
export async function writeExpense(
	tx: DbTransaction,
	input: ExpenseCreateInput,
): Promise<ExpenseCreateOutcome> {
	await assertPrivateImageCanBeAttached(tx, input.wgId, input.imageUrl);

	let template: RecurringTemplate | null = null;
	if (input.recurring) {
		const existing = await findRecurringExpense(tx, input.wgId, input.recurring);
		if (existing) return existingOutcome(existing);

		const [locked] = await tx
			.select()
			.from(recurringExpenses)
			.where(
				and(eq(recurringExpenses.id, input.recurring.id), eq(recurringExpenses.wgId, input.wgId)),
			)
			.limit(1)
			.for('update');
		if (!locked) throw new TransactionAbort('recurring_expense_not_found');
		if (locked.pausedAt) throw new TransactionAbort('recurring_paused');
		if (locked.nextDueAt.getTime() !== input.recurring.expectedDueAt.getTime()) {
			throw new TransactionAbort('recurring_expense_already_advanced');
		}
		if (
			input.recurring.expectedUpdatedAt &&
			input.recurring.expectedUpdatedAt.getTime() !== locked.updatedAt.getTime()
		) {
			throw new TransactionAbort('recurring_expense_changed');
		}
		template = locked;
	}
	// The route checked this before the payment lock; a move-out that committed meanwhile is
	// caught here, where no deactivation can run alongside.
	const memberIds = Array.from(
		new Set([input.paidByMemberId, ...input.splits.map((split) => split.debtorMemberId)]),
	);
	const activeIds = await findExpenseMemberIds(input.wgId, memberIds, tx);
	if (activeIds.size !== memberIds.length) throw new TransactionAbort('member_not_in_wg');
	// A template's charges stay in its currency, also after the flat switched.
	const currency = input.currency ?? template?.currency ?? input.flatCurrency;
	if (template && currency !== template.currency) throw new TransactionAbort('currency_invalid');
	const created = await insertExpenseWithSplits(tx, {
		wgId: input.wgId,
		paidByMemberId: input.paidByMemberId,
		amountCents: input.amountCents,
		currency,
		description: input.description,
		// A booked template charge keeps the template's category.
		category: template ? template.category : input.category,
		imageUrl: input.imageUrl,
		occurredAt: input.occurredAt,
		splits: input.splits,
		...(template ? { recurringExpenseId: template.id, recurringDueAt: template.nextDueAt } : {}),
	});
	const advanced = template ? await advanceRecurringDue(tx, template) : null;
	if (template && !advanced) throw new TransactionAbort('recurring_expense_already_advanced');
	const body: ExpenseCreateResponseBody = {
		expense: { ...created.expense, splits: created.splits },
		warning: null,
		...(advanced ? { recurringExpense: serializeRecurringExpense(advanced) } : {}),
	};
	return {
		status: 200,
		body,
		context: { created: created.expense, advanced },
	};
}

/**
 * A concurrent booking of the same recurring charge won the unique index; answer with its row.
 * Rethrows `error` when that row is gone after all.
 */
export function replayRecurringBooking(error: unknown) {
	return async (tx: DbTransaction, input: ExpenseCreateInput) => {
		const existing = input.recurring
			? await findRecurringExpense(tx, input.wgId, input.recurring)
			: null;
		if (!existing) throw error;
		return existingOutcome(existing);
	};
}

export function isRecurringDueUniqueViolation(error: unknown): boolean {
	return isUniqueViolation(error, 'expenses_recurring_due_unique_idx');
}

export function expenseCreateAbortResponse(error: unknown): NextResponse | null {
	if (!(error instanceof TransactionAbort)) return null;
	if (error.code === 'image_removed') return conflict('image_removed', 'image_removed');
	if (error.code === 'recurring_expense_not_found') return notFound('recurring_expense_not_found');
	if (error.code === 'recurring_paused') return badRequest('recurring_paused');
	if (error.code === 'recurring_expense_already_advanced') {
		return conflict('recurring_expense_already_advanced');
	}
	if (error.code === 'recurring_expense_changed') return conflict('recurring_expense_changed');
	if (error.code === 'member_not_in_wg') return badRequest('member_not_in_wg');
	if (error.code === 'currency_invalid') return badRequest('currency_invalid');
	return null;
}
