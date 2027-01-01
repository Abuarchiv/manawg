import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { toDayKey } from '@/core/utils/flat-day';
import { inputDateToIso } from '@/core/utils/local-date';
import { isRecurringDueAtInRange } from '@/core/validators/recurring-due-range';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { amountErrorReason, amountErrorValues } from '@/features/expenses/expense-constants';
import { participantsOrAll } from '@/features/expenses/expense-form-draft';
import {
	equalSplitParticipants,
	parseShareWeight,
	type SplitMode,
	templateShareInputs,
} from '@/features/expenses/expense-split-input';
import type { MemberOption, RecurringSplit } from '@/features/expenses/expense-types';
import { countMissedOccurrences } from '@/features/expenses/recurring-expenses';
import {
	buildShareSplits,
	distributeCentsEqually,
	type ShareWeight,
} from '@/features/expenses/split-math';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';

export type { SplitMode };

export interface RecurringFormValues {
	description: string;
	category: ExpenseCategory;
	amountCents: number;
	currency: string;
	paidByMemberId: string;
	intervalMonths: number;
	nextDueAt: string;
	splits: RecurringSplit[];
}

export type RecurringSplitBuildError =
	| 'amount_invalid'
	| 'invalid_share'
	| 'invalid_weight'
	| 'no_members'
	| 'splits_empty'
	| 'splits_mismatch';

export function buildEqualSplits(
	members: MemberOption[],
	amountCents: number,
	participantIds?: readonly string[] | null,
): RecurringSplit[] {
	// Only active members carry a share of a new equal split; members who
	// moved out stay in history but must not divide the amount.
	const active = members.some((member) => member.active)
		? members.filter((member) => member.active)
		: members;
	const participants = participantIds
		? active.filter((member) => participantIds.includes(member.id))
		: active;
	if (participants.length === 0) return [];
	const shares = distributeCentsEqually(
		amountCents,
		participants.map((member) => member.id),
	);
	return participants.map((member, index) => ({
		debtorMemberId: member.id,
		amountCents: shares[index] ?? 0,
	}));
}

/**
 * The members of a saved equal split (null = everyone), 'shares' when the template keeps share
 * weights, or 'manual' when the amounts are custom. Whoever has moved out leaves an equal split,
 * and it stays equal between the others.
 */
export function initialEqualParticipants(
	initial: RecurringFormValues | undefined,
	members: MemberOption[],
): string[] | null | 'manual' | 'shares' {
	if (!initial) return null;
	if (templateShareInputs(initial.splits)) return 'shares';
	const debtors = initial.splits.map(({ debtorMemberId: id }) => ({ id, active: true }));
	const staying = equalSplitParticipants(initial.amountCents, initial.splits, debtors)?.filter(
		(id) => members.some((member) => member.id === id && member.active),
	);
	return staying?.length ? participantsOrAll(staying, members) : 'manual';
}

/** The per-member inputs of the form: share weights for a weighted template, else amounts. */
export function initialManualMap(
	initial: RecurringFormValues | undefined,
	locale: Locale,
): Record<string, string> {
	if (!initial) return {};
	const weights = templateShareInputs(initial.splits);
	if (weights) return weights;
	return Object.fromEntries(
		initial.splits.map((split) => [
			split.debtorMemberId,
			formatAmountInput(split.amountCents, initial.currency, locale),
		]),
	);
}

const RECURRING_AMOUNT_ERROR_KEYS = {
	decimals: 'expenses-recurring.form.error.amountDecimals',
	tooLarge: 'expenses-recurring.form.error.amountMax',
	invalid: 'expenses-recurring.form.error.amountPositive',
} as const;

/** Why an amount field is rejected; above the maximum the amount is too large, not too small. */
export function recurringAmountError(
	amount: number | null,
	raw: string,
	currency: string,
	locale: Locale,
): Message {
	return {
		key: RECURRING_AMOUNT_ERROR_KEYS[amountErrorReason(amount, raw, currency)],
		values: amountErrorValues(currency, locale),
	};
}

/**
 * Whether a picked due date is outside the range the server accepts, and how many
 * back-bookings an accepted past date triggers. An unchanged edit date is never
 * checked, since the server accepts it as it is.
 */
export function recurringDueCheck(
	nextDueAt: string,
	initialNextDueAt: string | undefined,
	today: string,
	intervalMonths: number,
	zone: string,
): { outOfRange: boolean; missedBookings: number } {
	const changed = initialNextDueAt === undefined || nextDueAt !== toDayKey(initialNextDueAt, zone);
	const iso = inputDateToIso(nextDueAt, zone);
	if (!changed || iso === null) return { outOfRange: false, missedBookings: 0 };
	if (!isRecurringDueAtInRange(iso)) return { outOfRange: true, missedBookings: 0 };
	return {
		outOfRange: false,
		missedBookings: nextDueAt < today ? countMissedOccurrences(iso, intervalMonths, zone) : 0,
	};
}

const SPLIT_ERROR_KEYS = {
	invalid_share: 'expenses-recurring.form.error.invalidShare',
	invalid_weight: 'expenses-recurring.form.error.invalidWeight',
	splits_empty: 'expenses-recurring.form.error.splitsEmpty',
	splits_mismatch: 'expenses-recurring.errors.splitsMismatch',
} as const;

/** The error shown under the split fields for a failed manual split. */
export function recurringSplitError(reason: keyof typeof SPLIT_ERROR_KEYS): Message {
	return { key: SPLIT_ERROR_KEYS[reason] };
}

/** Splits for the form state: equal over active members, by share weights, or the manual amounts summing to the amount. */
export function buildRecurringSplits(input: {
	amountCents: number | null;
	splitMode: SplitMode;
	activeMembers: MemberOption[];
	splitCandidates: MemberOption[];
	manualSplits: Record<string, string>;
	participantIds?: readonly string[] | null;
	currency: string;
	locale: Locale;
}): RecurringSplit[] | RecurringSplitBuildError {
	const {
		amountCents: parsedAmountCents,
		splitMode,
		activeMembers,
		splitCandidates,
		manualSplits,
		participantIds,
		currency,
		locale,
	} = input;
	if (parsedAmountCents === null) return 'amount_invalid';
	if (splitMode === 'equal') {
		const equal = buildEqualSplits(activeMembers, parsedAmountCents, participantIds);
		if (equal.length === 0) return 'no_members';
		return equal;
	}
	if (splitMode === 'shares') {
		const weights: ShareWeight[] = [];
		for (const member of activeMembers) {
			const shares = parseShareWeight(manualSplits[member.id]);
			if (shares === null) return 'invalid_weight';
			if (shares > 0) weights.push({ debtorMemberId: member.id, shares });
		}
		if (weights.length === 0) return 'invalid_weight';
		return buildShareSplits(parsedAmountCents, weights);
	}
	const splits: RecurringSplit[] = [];
	let sum = 0;
	for (const member of splitCandidates) {
		const raw = manualSplits[member.id] ?? '';
		if (raw.trim().length === 0) continue;
		const cents = parseAmount(raw, currency, locale);
		if (cents === null) return 'invalid_share';
		if (cents === 0) continue;
		splits.push({ debtorMemberId: member.id, amountCents: cents });
		sum += cents;
	}
	if (splits.length === 0) return 'splits_empty';
	if (sum !== parsedAmountCents) return 'splits_mismatch';
	return splits;
}
