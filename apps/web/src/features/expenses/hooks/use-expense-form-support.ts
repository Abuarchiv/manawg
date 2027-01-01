'use client';

import { useLocale } from 'next-intl';
import { useEffect, useState } from 'react';
import { queueEditBlock, removeQueuedAction } from '@/core/offline/offline-client';
import type { OfflineActionType } from '@/core/offline/offline-queue';
import {
	buildSplitsFromForm,
	type SplitInputResult,
} from '@/features/expenses/expense-split-input';
import type { ExpenseFormField, ExpenseFormFieldErrors } from '@/features/expenses/expense-types';
import { useMessage } from '@/shared/i18n/message';
import type { ExpenseFormState, ExpensePageContext } from './expense-page-context';
import { splitRotation } from './unsent-expense';

/** Field validation state and the queue/split helpers the expense and template save paths share. */
export function useExpenseFormSupport(
	{ wg, members, expenses, notify, reload }: ExpensePageContext,
	form: ExpenseFormState,
) {
	const locale = useLocale();
	const t = useMessage();
	const [fieldErrors, setFieldErrors] = useState<ExpenseFormFieldErrors>({});
	const [validationAttempt, setValidationAttempt] = useState(0);

	useEffect(() => {
		if (!form.showForm) setFieldErrors({});
	}, [form.showForm]);

	function setValidationErrors(errors: ExpenseFormFieldErrors): void {
		setFieldErrors(errors);
		setValidationAttempt((attempt) => attempt + 1);
	}

	/** A change of `field` clears what the last attempt said about it. */
	function clearFieldError(field: ExpenseFormField): void {
		// These two are about the record behind the form, not about a field.
		if (!form.conflictExpenseId && !form.invalidEditDraft) form.setFormError(null);
		setFieldErrors((current) => {
			if (!current[field]) return current;
			const next = { ...current };
			delete next[field];
			return next;
		});
	}

	function buildSplits(amountCents: number): SplitInputResult {
		return buildSplitsFromForm({
			splitMode: form.splitMode,
			members,
			manualSplits: form.manualSplits,
			participantIds: form.extras.participantIds,
			amountCents,
			currency: form.currency ?? wg.currency,
			locale,
			// Cycles the "+1 cent" recipient across expenses so the same person
			// doesn't always eat the leftover cent on uneven splits.
			rotationOffset: splitRotation(expenses),
			// Editing keeps the saved per-member shares when nothing that
			// affects them changed, so a settled share is not reopened.
			previousSplits: form.editingExpense
				? expenses.find((expense) => expense.id === form.editingExpense?.id)?.splits
				: undefined,
		});
	}

	async function clearEditedQueueItem(
		expectedTypes?: readonly OfflineActionType[],
	): Promise<boolean> {
		const { queueEditId } = form;
		if (!queueEditId) return true;
		if (!(await removeQueuedAction(queueEditId, expectedTypes))) return false;
		form.setQueueEditId(null);
		form.setQueueEditType(null);
		form.setRecurringNextDueAt(null);
		return true;
	}

	/** The edited queue entry may have been synced meanwhile; a new create would duplicate it. */
	function stopQueueEdit(type: OfflineActionType): boolean {
		const { queueEditId, queueEditType } = form;
		if (!queueEditId || queueEditType !== type) return false;
		const block = queueEditBlock(queueEditId);
		if (!block) return false;
		if (block === 'unclear') {
			notify.warning(t({ key: 'offline.state.reviewRequired' }));
			return true;
		}
		form.resetForm();
		form.setShowForm(false);
		notify.warning(t({ key: 'expenses-form.notices.queueEditAlreadySent' }));
		void reload();
		return true;
	}

	return {
		fieldErrors,
		validationAttempt,
		setFieldErrors,
		setValidationErrors,
		clearFieldError,
		buildSplits,
		clearEditedQueueItem,
		stopQueueEdit,
	};
}

export type ExpenseFormSupport = ReturnType<typeof useExpenseFormSupport>;
