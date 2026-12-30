import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import type { RecurringFormValues } from '@/features/expenses/recurring-form-model';
import { type MissingTemplate, takeInBody } from '@/features/expenses/recurring-missing';
import { api, errorCode } from '~/lib/api';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { sameBody } from '~/lib/idempotent';
import { flatKey, flatPath, type RecurringResponse } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

type Answer = { recurringExpense: RecurringExpense };

/** Changes one fixed cost. Each call answers with null when it worked, else with the code. */
export function useRecurringActions() {
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const [busy, setBusy] = useState<'save' | 'pause' | 'remove' | null>(null);
	const key = flatKey(flat, 'recurring-expenses');

	const edit = (change: (items: RecurringExpense[]) => RecurringExpense[]) =>
		client.setQueryData<RecurringResponse>(
			key,
			(data) => data && { recurringExpenses: change(data.recurringExpenses) },
		);

	/** Reads the list again; the start page names what is due. */
	function reload() {
		void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
		return client.invalidateQueries({ queryKey: key });
	}

	async function run(
		action: NonNullable<typeof busy>,
		send: () => Promise<void>,
	): Promise<string | null> {
		setBusy(action);
		try {
			await send();
			successFeedback();
			void reload();
			return null;
		} catch (cause) {
			errorFeedback();
			const code = errorCode(cause);
			const reloaded = reload();
			// The next try starts from what the server has now.
			if (code === 'recurring_expense_changed' || code === 'recurring_expense_not_found')
				await reloaded;
			setBusy(null);
			return code;
		}
	}

	async function patch(id: string, body: object) {
		const { recurringExpense } = await api<Answer>(
			flatPath(flat, `recurring-expenses/${encodeURIComponent(id)}`),
			{
				method: 'PATCH',
				body,
				memberId: flat.memberId,
			},
		);
		edit((items) => items.map((item) => (item.id === id ? recurringExpense : item)));
	}

	const create = (values: RecurringFormValues) =>
		run('save', async () => {
			const { recurringExpense } = await idempotent(
				'create',
				sameBody(values),
				(idempotencyKey, body) =>
					api<Answer>(flatPath(flat, 'recurring-expenses'), {
						method: 'POST',
						body,
						memberId: flat.memberId,
						idempotencyKey,
					}),
			);
			edit((items) => [
				...items.filter((item) => item.id !== recurringExpense.id),
				recurringExpense,
			]);
		});

	const save = (stored: RecurringExpense, changes: Partial<RecurringFormValues>) =>
		run('save', () =>
			patch(stored.id, {
				...changes,
				expectedNextDueAt: stored.nextDueAt,
				...(stored.updatedAt ? { expectedUpdatedAt: stored.updatedAt } : {}),
			}),
		);

	/** Takes people who moved in later into the shares of these fixed costs. */
	const takeIn = (entries: readonly MissingTemplate<RecurringExpense>[]) =>
		run('save', async () => {
			for (const { template, splits } of entries) {
				if (splits) await patch(template.id, takeInBody(template, splits));
			}
		});

	const setPaused = ({ id }: RecurringExpense, paused: boolean) =>
		run('pause', async () => {
			await patch(id, { paused });
			setBusy(null);
		});

	const remove = ({ id }: RecurringExpense) =>
		run('remove', async () => {
			try {
				await api(flatPath(flat, `recurring-expenses/${encodeURIComponent(id)}`), {
					method: 'DELETE',
					memberId: flat.memberId,
				});
			} catch (cause) {
				// An earlier attempt without an answer, or someone else, has already deleted it.
				if (errorCode(cause) !== 'recurring_expense_not_found') throw cause;
			}
			await client.cancelQueries({ queryKey: key });
			edit((items) => items.filter((item) => item.id !== id));
		});

	return { create, save, takeIn, setPaused, remove, busy };
}
