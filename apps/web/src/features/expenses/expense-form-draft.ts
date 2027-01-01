import type { OfflineActionType } from '@/core/offline/offline-queue';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { parseTimestamp } from '@/core/utils/time';
import { isSupportedCurrency } from '@/core/validators/currencies';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { buildExpensePrefillDraft } from '@/features/expenses/expense-prefill';
import {
	equalSplitParticipants,
	type SplitMemberLike,
	type SplitMode,
} from '@/features/expenses/expense-split-input';
import type {
	Expense,
	ExpenseSplitShare,
	RecurringExpense,
} from '@/features/expenses/expense-types';
import { rotateRemainderCents } from '@/features/expenses/recurring-split-rotation';
import type { Locale } from '@/shared/i18n/locale';

/** The `desc`, `amount`, `paidBy`, `category` and `categoryHint` search params of a deep link into the form. */
export interface ExpensePrefillParams {
	description: string | null;
	amount: string | null;
	paidBy: string | null;
	category: string | null;
	categoryHint: string | null;
}

export type { SplitMode };

export type ExpenseSuggestion = Omit<
	NonNullable<ReturnType<typeof buildExpensePrefillDraft>>,
	'splitMode'
> & {
	splitMode: SplitMode;
	recurringSourceId: string | null;
	/** The currency of the fixed cost it was made from; otherwise the flat's. */
	currency?: string;
	category?: ExpenseCategory;
	/** Used when the member has no earlier expense with this description; never forced. */
	categoryHint?: ExpenseCategory;
};

/**
 * What a restored draft may contain. Everything is optional because the draft
 * is user-controlled localStorage data from a possibly older app version.
 *
 * A `type` rather than an `interface` on purpose: only type aliases get the
 * implicit index signature that `readDraft`'s `Record<string, unknown>`
 * constraint requires.
 */
export type ExpenseDraft = {
	recurringSourceId?: string | null;
	editingExpense?: unknown;
	description?: string;
	category?: string;
	/** The category last saved in this flat; a new expense starts on it. */
	lastCategory?: string;
	amountStr?: string;
	/** Set when the amount belongs to a saved entry; a new expense is in the flat's currency. */
	currency?: string | null;
	imageUrl?: string | null;
	paidByMemberId?: string;
	splitMode?: SplitMode;
	manualSplits?: Record<string, string>;
	occurredOn?: string | null;
	participantIds?: string[] | null;
	queueEditId?: string;
	queueEditType?: OfflineActionType;
	recurringIntervalMonths?: number;
	recurringNextDueAt?: string;
	recurringAnchorAt?: string;
};

export type ExpenseEditReference = Pick<Expense, 'id' | 'updatedAt'> & {
	currency?: Expense['currency'];
};

export type DraftEditTarget =
	| { kind: 'none' }
	| { kind: 'valid'; reference: ExpenseEditReference }
	| { kind: 'invalid' };

/**
 * Which expense a restored draft edits. Only an id and a parseable `updatedAt` (the optimistic
 * concurrency check) make a usable reference; anything else is reported as damaged instead of
 * silently turning the edit into a new expense.
 */
export function parseDraftEditTarget(target: unknown): DraftEditTarget {
	if (target === undefined || target === null) return { kind: 'none' };
	if (
		typeof target === 'object' &&
		'id' in target &&
		typeof target.id === 'string' &&
		/^[a-z0-9-]{1,128}$/i.test(target.id) &&
		'updatedAt' in target &&
		typeof target.updatedAt === 'string' &&
		parseTimestamp(target.updatedAt) !== null
	) {
		const currency = 'currency' in target ? target.currency : null;
		return {
			kind: 'valid',
			reference: {
				id: target.id,
				updatedAt: target.updatedAt,
				...(isSupportedCurrency(currency) ? { currency } : {}),
			},
		};
	}
	return { kind: 'invalid' };
}

/** Turns stored cent shares into the texts the manual inputs display. */
export function splitsToManualInput(
	splits: ReadonlyArray<ExpenseSplitShare>,
	currency: string,
	locale: Locale,
): Record<string, string> {
	return Object.fromEntries(
		splits.map((split) => [
			split.debtorMemberId,
			formatAmountInput(split.amountCents, currency, locale),
		]),
	);
}

/** A one-off expense prefilled from a due fixed-cost template. */
export function recurringTemplateSuggestion(
	template: RecurringExpense,
	locale: Locale,
): ExpenseSuggestion {
	// A manual booking charges the extra cent to the same person as the automatic one.
	const splits = rotateRemainderCents(
		template.splits,
		template.amountCents,
		new Date(template.nextDueAt),
		template.intervalMonths,
	);
	return {
		description: template.description,
		category: template.category,
		amountStr: formatAmountInput(template.amountCents, template.currency, locale),
		currency: template.currency,
		imageUrl: null,
		paidByMemberId: template.paidByMemberId,
		splitMode: 'manual',
		manualSplits: splitsToManualInput(splits, template.currency, locale),
		recurringSourceId: template.id,
	};
}

/** The participants of a queued expense when its saved shares are an equal split, else null. */
export function queuedEqualParticipants(
	draft: ExpenseDraft,
	members: readonly SplitMemberLike[],
	currency: string,
	locale: Locale,
): string[] | null {
	const amount = parseAmount(draft.amountStr ?? '', currency, locale);
	if (amount === null || !draft.manualSplits) return null;
	const splits = Object.entries(draft.manualSplits).flatMap(([debtorMemberId, value]) => {
		const share = parseAmount(value, currency, locale);
		return share === null ? [] : [{ debtorMemberId, amountCents: share }];
	});
	return equalSplitParticipants(amount, splits, members);
}

/** `null` stands for "every active member". */
export function participantsOrAll(
	participants: string[],
	members: readonly SplitMemberLike[],
): string[] | null {
	return participants.length === members.filter((member) => member.active).length
		? null
		: participants;
}

/** The member fields this hook reads; structural so it needs no WG context provider. */
interface FormMember {
	id: string;
	active: boolean;
}

export interface UseExpenseFormOptions {
	shareCode: string;
	members: readonly FormMember[];
	identityMemberId: string;
	// URL handoffs preserve an existing draft until the resident explicitly replaces it.
	prefill: ExpensePrefillParams;
	recurringId: string | null;
	/** The loaded expenses, newest first; the default category is read from them. */
	expenses: readonly Pick<Expense, 'description' | 'category' | 'paidByMemberId'>[];
	/** Resolves `recurringId`, whose template may not be loaded yet. */
	recurringExpenses: readonly RecurringExpense[];
}

/**
 * How a saved expense opens in the form. "Equal" only as largest-remainder rounding produces it
 * among active members (all or a subset); a share that differs by one unit or of someone who
 * moved out makes it a manual split.
 */
export function expenseSplitFields(
	expense: Expense,
	members: readonly SplitMemberLike[],
	locale: Locale,
): { splitMode: SplitMode; participantIds: string[] | null; manualSplits: Record<string, string> } {
	const participants = equalSplitParticipants(expense.amountCents, expense.splits, members);
	return participants
		? {
				splitMode: 'equal',
				participantIds: participantsOrAll(participants, members),
				manualSplits: {},
			}
		: {
				splitMode: 'manual',
				participantIds: null,
				manualSplits: splitsToManualInput(expense.splits, expense.currency, locale),
			};
}
