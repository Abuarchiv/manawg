'use client';

import { useCallback, useMemo, useState } from 'react';
import type { OfflineActionType } from '@/core/offline/offline-queue';
import { RECURRING_INTERVAL_OPTIONS } from '@/features/expenses/expense-constants';
import type { ExpenseDraft } from '@/features/expenses/expense-form-draft';

/**
 * The form fields that only matter for fixed costs or for an entry from the offline queue.
 * They travel with the draft and are cleared whenever the form switches to another record.
 */
export function useExpenseQueuedFields() {
	const [queueEditId, setQueueEditId] = useState<string | null>(null);
	const [queueEditType, setQueueEditType] = useState<OfflineActionType | null>(null);
	const [recurringIntervalMonths, setRecurringIntervalMonths] = useState(1);
	const [recurringNextDueAt, setRecurringNextDueAt] = useState<string | null>(null);
	/** The start day of a queued fixed cost; one begun on the 31st stays on month ends. */
	const [recurringAnchorAt, setRecurringAnchorAt] = useState<string | null>(null);
	/** A new expense that also becomes a fixed cost; null for once only. */
	const [repeatMonths, setRepeatMonths] = useState<number | null>(null);

	// Stable while no field changes, so effects can list it as a dependency.
	const draftFields = useMemo(
		() => ({
			queueEditId,
			queueEditType,
			recurringIntervalMonths,
			recurringNextDueAt,
			recurringAnchorAt: recurringAnchorAt ?? undefined,
			// Left out of the draft while unset: a draft without it counts as empty.
			repeatMonths: repeatMonths ?? undefined,
		}),
		[
			queueEditId,
			queueEditType,
			recurringIntervalMonths,
			recurringNextDueAt,
			recurringAnchorAt,
			repeatMonths,
		],
	);
	const clear = useCallback((): void => {
		setQueueEditId(null);
		setQueueEditType(null);
		setRecurringIntervalMonths(1);
		setRecurringNextDueAt(null);
		setRecurringAnchorAt(null);
		setRepeatMonths(null);
	}, []);
	const restore = useCallback((draft: ExpenseDraft & { repeatMonths?: unknown }): void => {
		if (draft.queueEditId) setQueueEditId(draft.queueEditId);
		if (draft.queueEditType) setQueueEditType(draft.queueEditType);
		if (draft.recurringIntervalMonths) setRecurringIntervalMonths(draft.recurringIntervalMonths);
		if (draft.recurringNextDueAt) setRecurringNextDueAt(draft.recurringNextDueAt);
		if (draft.recurringAnchorAt) setRecurringAnchorAt(draft.recurringAnchorAt);
		const repeat = RECURRING_INTERVAL_OPTIONS.find(({ value }) => value === draft.repeatMonths);
		if (repeat) setRepeatMonths(repeat.value);
	}, []);

	return {
		queueEditId,
		setQueueEditId,
		queueEditType,
		setQueueEditType,
		recurringIntervalMonths,
		setRecurringIntervalMonths,
		recurringNextDueAt,
		setRecurringNextDueAt,
		recurringAnchorAt,
		repeatMonths,
		setRepeatMonths,
		draftFields,
		clear,
		restore,
	};
}
