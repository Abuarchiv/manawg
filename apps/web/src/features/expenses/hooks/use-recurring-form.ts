import { useLocale } from 'next-intl';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useTodayInputValue } from '@/core/hooks/use-today-input-value';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { toDayKey } from '@/core/utils/flat-day';
import { inputDateOrToday, inputDateToIso } from '@/core/utils/local-date';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { DESCRIPTION_MAX_LENGTH, isValidAmount } from '@/features/expenses/expense-constants';
import { resolveDefaultCategory } from '@/features/expenses/expense-default-category';
import {
	buildSplitsFromForm,
	defaultShareWeights,
	payerOptions,
	splitCandidates as splitCandidatesFor,
} from '@/features/expenses/expense-split-input';
import type { MemberOption } from '@/features/expenses/expense-types';
import {
	buildRecurringSplits,
	initialEqualParticipants,
	initialManualMap,
	type RecurringFormValues,
	recurringAmountError,
	recurringDueCheck,
	recurringSplitError,
	type SplitMode,
} from '@/features/expenses/recurring-form-model';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';

const DESCRIPTION_ERROR: Message = { key: 'expenses-recurring.form.error.description' };
const DUE_MISSING_ERROR: Message = { key: 'expenses-recurring.form.error.dueMissing' };
const DUE_OUT_OF_RANGE_ERROR: Message = { key: 'expenses-recurring.form.error.dueOutOfRange' };
const NO_MEMBERS_ERROR: Message = { key: 'expenses-recurring.form.error.noMembers' };

interface RecurringFormInput {
	members: MemberOption[];
	initial: RecurringFormValues | undefined;
	suggestion: string | RecurringFormValues | undefined;
	defaultPaidByMemberId: string;
	/** What a new fixed cost is in; a saved one keeps its own. */
	flatCurrency: string;
	/** The flat's zone, which decides on the day a fixed cost is booked. */
	zone: string;
	onSubmit: (values: RecurringFormValues) => void;
}

/** Fields, live split and validation of the fixed cost form. */
export function useRecurringForm({
	members,
	initial,
	suggestion,
	defaultPaidByMemberId,
	flatCurrency,
	zone,
	onSubmit,
}: RecurringFormInput) {
	const locale = useLocale() as Locale;
	// Only active members are offered for new selections. `payerOptions` and `splitCandidatesFor`
	// add moved-out members an existing template still references, so editing never silently
	// drops or reassigns a participant.
	const activeMembers = useMemo(() => members.filter((member) => member.active), [members]);
	// What the fields start with. A suggestion with values still makes a new entry, so everything
	// about editing reads `initial`.
	const seed = initial ?? (typeof suggestion === 'object' ? suggestion : undefined);

	const currency = seed?.currency ?? flatCurrency;

	const [description, setDescription] = useState(
		seed?.description ?? (typeof suggestion === 'string' ? suggestion : ''),
	);
	// null until the resident picks one: the words decide, and without a hint in them a fixed cost
	// is most likely about the flat itself.
	const [pickedCategory, setCategory] = useState<ExpenseCategory | null>(seed?.category ?? null);
	const category =
		pickedCategory ??
		resolveDefaultCategory({
			description,
			expenses: [],
			memberId: defaultPaidByMemberId,
			lastCategory: 'housing',
			ui: locale,
		});
	const [amountStr, setAmountStr] = useState(
		seed ? formatAmountInput(seed.amountCents, currency, locale) : '',
	);
	const [paidByMemberId, setPaidByMemberId] = useState(
		seed?.paidByMemberId ?? defaultPaidByMemberId,
	);
	const [intervalMonths, setIntervalMonths] = useState(seed?.intervalMonths ?? 1);
	// null until the resident picks a day, so a new subscription follows the current day.
	const [pickedNextDueAt, setNextDueAt] = useState<string | null>(
		seed ? toDayKey(seed.nextDueAt, zone) : null,
	);
	const today = useTodayInputValue();
	const nextDueAt = pickedNextDueAt ?? today;
	const initialParticipants = initialEqualParticipants(seed, activeMembers);
	const customSplit = initialParticipants === 'manual' || initialParticipants === 'shares';
	const [splitMode, setSplitMode] = useState<SplitMode>(
		customSplit ? initialParticipants : 'equal',
	);
	const [participantIds, setParticipantIds] = useState<string[] | null>(
		customSplit ? null : initialParticipants,
	);
	const [manualSplits, setManualSplits] = useState<Record<string, string>>(
		initialManualMap(seed, locale),
	);
	const [error, setError] = useState<Message | null>(null);
	const [splitError, setSplitError] = useState<Message | null>(null);
	const formRef = useRef<HTMLFormElement>(null);
	const [validationAttempt, setValidationAttempt] = useState(0);

	// Each submit moves focus to the first invalid field, so a rejection puts its message in view.
	useEffect(() => {
		if (validationAttempt === 0) return;
		formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
	}, [validationAttempt]);

	const typedAmount = parseAmount(amountStr, currency, locale);
	const amountCents = isValidAmount(typedAmount) ? typedAmount : null;
	const trimmedDescription = description.trim();
	const descriptionInvalid =
		trimmedDescription.length === 0 || trimmedDescription.length > DESCRIPTION_MAX_LENGTH;
	// A start in the past is booked retroactively by the daily run; say so before it happens.
	const dueCheck = recurringDueCheck(nextDueAt, initial?.nextDueAt, today, intervalMonths, zone);
	const dueMissing = nextDueAt.trim().length === 0;

	const descriptionError = error && descriptionInvalid ? DESCRIPTION_ERROR : null;
	const amountError =
		error && amountCents === null
			? recurringAmountError(typedAmount, amountStr, currency, locale)
			: null;
	const nextDueError =
		error && (dueMissing || dueCheck.outOfRange)
			? dueMissing
				? DUE_MISSING_ERROR
				: DUE_OUT_OF_RANGE_ERROR
			: null;
	// Every other error stands at its field and goes away as soon as that field is right.
	const formError = error === NO_MEMBERS_ERROR ? error : null;

	const splitCandidates = splitCandidatesFor(members, splitMode, manualSplits);
	// An equal split that did not change keeps its leftover cent with the same resident: the form
	// shows the saved share, and editing the description moves no money.
	const equal =
		splitMode === 'equal' && amountCents !== null
			? buildSplitsFromForm({
					splitMode,
					members,
					manualSplits,
					amountCents,
					currency,
					locale,
					rotationOffset: 0,
					participantIds,
					previousSplits: seed?.splits,
				})
			: null;
	const splits = equal?.ok
		? equal.splits
		: buildRecurringSplits({
				amountCents,
				splitMode,
				activeMembers,
				splitCandidates,
				manualSplits,
				participantIds,
				currency,
				locale,
			});

	function changeSplitMode(next: SplitMode): void {
		// The inputs hold weights in one mode and amounts in the other. The amounts start with
		// what everyone carries right now, so the split adds up from the first moment.
		if (next === 'shares') setManualSplits(defaultShareWeights(activeMembers, participantIds));
		else if (next === 'manual') {
			setManualSplits(
				typeof splits === 'string'
					? {}
					: Object.fromEntries(
							splits.map((split) => [
								split.debtorMemberId,
								formatAmountInput(split.amountCents, currency, locale),
							]),
						),
			);
		}
		setSplitMode(next);
		setSplitError(null);
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>): void {
		event.preventDefault();
		setError(null);
		setSplitError(null);
		setValidationAttempt((attempt) => attempt + 1);
		const dueOn = inputDateOrToday(pickedNextDueAt);
		if (descriptionInvalid) {
			setError(DESCRIPTION_ERROR);
			return;
		}
		if (amountCents === null) {
			setError(recurringAmountError(typedAmount, amountStr, currency, locale));
			return;
		}
		// An unchanged date keeps the stored timestamp: otherwise every edit would move it to
		// 12:00 local time, and the server would reject a long-overdue date as out of range.
		const nextDueAtIso =
			initial && dueOn === toDayKey(initial.nextDueAt, zone)
				? initial.nextDueAt
				: inputDateToIso(dueOn, zone);
		if (nextDueAtIso === null) {
			setError(DUE_MISSING_ERROR);
			return;
		}
		if (dueCheck.outOfRange) {
			setError(DUE_OUT_OF_RANGE_ERROR);
			return;
		}
		if (typeof splits === 'string') {
			if (splits === 'amount_invalid') setError(recurringAmountError(null, '', currency, locale));
			else if (splits === 'no_members') setError(NO_MEMBERS_ERROR);
			// A new object every time: a second try with the same mistake leads to its field again.
			else setSplitError({ ...recurringSplitError(splits) });
			return;
		}
		onSubmit({
			description: trimmedDescription,
			category,
			amountCents,
			currency,
			paidByMemberId,
			intervalMonths,
			nextDueAt: nextDueAtIso,
			splits,
		});
	}

	return {
		formRef,
		handleSubmit,
		description,
		setDescription,
		descriptionError,
		category,
		setCategory,
		amountStr,
		currency,
		changeAmount(next: string) {
			setAmountStr(next);
			setSplitError(null);
		},
		amountCents,
		amountError,
		payers: payerOptions(members, paidByMemberId),
		paidByMemberId,
		setPaidByMemberId,
		intervalMonths,
		setIntervalMonths,
		nextDueAt,
		setNextDueAt,
		nextDueError,
		missedBookings: dueCheck.missedBookings,
		formError,
		split: {
			mode: splitMode,
			changeMode: changeSplitMode,
			candidates: splitCandidates,
			participantIds,
			changeParticipants(ids: string[] | null) {
				setParticipantIds(ids);
				setSplitError(null);
			},
			manual: manualSplits,
			changeManual(memberId: string, value: string) {
				setManualSplits((current) => ({ ...current, [memberId]: value }));
				setSplitError(null);
			},
			error: splitError,
			/** The shares the form would save; null while they cannot be computed. */
			preview: typeof splits === 'string' ? null : splits,
		},
	};
}

export type RecurringFormState = ReturnType<typeof useRecurringForm>;
