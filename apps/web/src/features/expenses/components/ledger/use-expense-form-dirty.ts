import { useEffect, useRef } from 'react';
import type { SplitMode } from '@/features/expenses/expense-form-draft';

interface ExpenseFormDirtyInput {
	description: string;
	category: string;
	amountStr: string;
	paidByMemberId: string;
	splitMode: SplitMode;
	manualSplits: Record<string, string>;
	imageUrl: string | null;
	occurredOn: string | null;
	participantIds: string[] | null;
	recurringIntervalMonths: number;
	repeatMonths: number | null;
	identityMemberId: string;
	/** The category an untouched new expense starts on. */
	emptyCategory: string;
	/** Which record the form edits; a new mode takes a new baseline. */
	formModeKey: string;
	/** Editing starts from the record's values, a new expense from the empty form. */
	startsFromCurrentValues: boolean;
}

/** Whether the form differs from what it started with, so closing it should ask first. */
export function useExpenseFormDirty({
	description,
	category,
	amountStr,
	paidByMemberId,
	splitMode,
	manualSplits,
	imageUrl,
	occurredOn,
	participantIds,
	recurringIntervalMonths,
	repeatMonths,
	identityMemberId,
	emptyCategory,
	formModeKey,
	startsFromCurrentValues,
}: ExpenseFormDirtyInput): boolean {
	const formStateKey = JSON.stringify({
		description,
		category,
		amountStr,
		paidByMemberId,
		splitMode,
		// What the fields still hold after going back to equal parts does not count.
		manualSplits:
			splitMode === 'equal'
				? []
				: Object.entries(manualSplits)
						.filter(([, value]) => value.trim())
						.sort(([left], [right]) => left.localeCompare(right)),
		imageUrl,
		occurredOn,
		participantIds: participantIds ? [...participantIds].sort() : null,
		recurringIntervalMonths,
		repeatMonths,
	});
	const emptyFormStateKey = JSON.stringify({
		description: '',
		category: emptyCategory,
		amountStr: '',
		paidByMemberId: identityMemberId,
		splitMode: 'equal',
		manualSplits: [],
		imageUrl: null,
		occurredOn: null,
		participantIds: null,
		recurringIntervalMonths: 1,
		repeatMonths: null,
	});
	const initialStateKey = startsFromCurrentValues ? formStateKey : emptyFormStateKey;
	const initialFormStateRef = useRef({ formModeKey, formStateKey: initialStateKey });

	useEffect(() => {
		if (initialFormStateRef.current.formModeKey === formModeKey) return;
		initialFormStateRef.current = { formModeKey, formStateKey: initialStateKey };
	}, [formModeKey, initialStateKey]);

	return initialFormStateRef.current.formStateKey !== formStateKey;
}
