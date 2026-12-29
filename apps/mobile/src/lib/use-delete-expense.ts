import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { hasSettledShares } from '@/features/expenses/expense-delete-guard';
import { expenseActionError } from '@/features/expenses/expense-errors';
import type { ExpensesResponse } from '@/features/expenses/expense-list-response';
import type { Expense } from '@/features/expenses/expense-types';
import type { Message } from '@/shared/i18n/message';
import { useSnackbar } from '~/components/snackbar';
import { api, errorCode } from '~/lib/api';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIsOpen } from '~/lib/use-is-open';

/** Whether the server would let this member delete the expense. */
export function canDelete(expense: Expense, memberId: string): boolean {
	const involved =
		expense.paidByMemberId === memberId ||
		expense.splits.some((split) => split.debtorMemberId === memberId);
	return involved && !hasSettledShares(expense);
}

export function useDeleteExpense({ onDeleted }: { onDeleted: () => void }) {
	const t = useT();
	const show = useSnackbar();
	const isOpen = useIsOpen();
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
				const problem: Message =
					code === 'not_owner'
						? { key: 'expenses.notices.deleteForbidden' }
						: expenseActionError(code);
				if (isOpen()) setError(problem);
				else show({ text: t(problem) });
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
