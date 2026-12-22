import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { hasSettledShares } from '@/features/expenses/expense-delete-guard';
import { expenseActionError } from '@/features/expenses/expense-errors';
import type { ExpensesResponse } from '@/features/expenses/expense-list-response';
import type { Expense } from '@/features/expenses/expense-types';
import type { Message, MessageKey } from '@/shared/i18n/message';
import { api, errorCode } from '~/lib/api';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';

/** Why the server would refuse to delete this expense, or null when it may go. */
export function deleteBarrier(expense: Expense, memberId: string): MessageKey | null {
	const involved =
		expense.paidByMemberId === memberId ||
		expense.splits.some((split) => split.debtorMemberId === memberId);
	if (!involved) return 'expenses.notices.deleteForbidden';
	return hasSettledShares(expense) ? 'expenses.errors.hasSettledShares' : null;
}

export function useDeleteExpense({ onDeleted }: { onDeleted: () => void }) {
	const flat = useFlat();
	const client = useQueryClient();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<Message | null>(null);
	const key = flatKey(flat, 'expenses');

	const reload = () => {
		void client.invalidateQueries({ queryKey: key });
		void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
	};

	async function remove(expense: Expense) {
		setBusy(true);
		setError(null);
		try {
			await api(flatPath(flat, `expenses/${expense.id}`), {
				method: 'DELETE',
				memberId: flat.memberId,
			});
		} catch (cause) {
			const code = errorCode(cause);
			// An earlier attempt without an answer, or someone else, has already deleted it.
			if (code !== 'expense_not_found') {
				setError(
					code === 'not_owner'
						? { key: 'expenses.notices.deleteForbidden' }
						: expenseActionError(code),
				);
				setBusy(false);
				errorFeedback();
				reload();
				return;
			}
		}
		await client.cancelQueries({ queryKey: key });
		client.setQueryData<ExpensesResponse>(
			key,
			(data) =>
				data && { ...data, expenses: data.expenses.filter((item) => item.id !== expense.id) },
		);
		successFeedback();
		onDeleted();
		reload();
	}

	return { remove, busy, error };
}
