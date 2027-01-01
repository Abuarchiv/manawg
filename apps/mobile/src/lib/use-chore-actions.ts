import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { mutationError } from '@/core/http/error-codes';
import type { ChoreEditChanges } from '@/features/chores/chore-edit';
import type { Chore, ChoreListResponse } from '@/features/chores/components/chore-types';
import type { Message, MessageKey } from '@/shared/i18n/message';
import { api, errorCode } from '~/lib/api';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { useShownChore } from '~/lib/hidden-members';
import { sameBody } from '~/lib/idempotent';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

/** What to say about a skip or a removal that was refused; `subject` names it. */
export function choreRefusal(subject: MessageKey, code: string): Message {
	return mutationError(
		{ key: subject },
		code,
		{
			chore_occurrence_changed: { key: 'chores.completion.occurrenceChanged' },
			chore_not_found: { key: 'chores.completion.notFound' },
			admin_required: { key: 'chores.actions.adminRequired' },
		},
		{ key: 'chores.errors.sentence', values: { subject: { key: subject } } },
	);
}

/** Changes one chore of the plan. Each call answers with null when it worked, else with the code. */
export function useChoreActions() {
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const [busy, setBusy] = useState<'save' | 'skip' | 'remove' | null>(null);
	const shown = useShownChore();
	const key = flatKey(flat, 'chores');

	const edit = (change: (chores: Chore[]) => Chore[]) =>
		client.setQueryData<ChoreListResponse>(
			key,
			(data) => data && { ...data, chores: change(data.chores) },
		);
	const merge = (id: string, stored: Partial<Chore>) =>
		edit((chores) => chores.map((item) => (item.id === id ? { ...item, ...stored } : item)));

	/** Reads the plan again and returns the chore as it is to be shown now. */
	async function reload(id: string): Promise<Chore | undefined> {
		void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
		// A change of hands also closes the request to swap the chore.
		void client.invalidateQueries({ queryKey: flatKey(flat, 'announcements') });
		await client.invalidateQueries({ queryKey: key });
		const latest = client
			.getQueryData<ChoreListResponse>(key)
			?.chores.find((item) => item.id === id);
		return latest && shown(latest);
	}

	/** Runs one write; null when it worked, else the code of the refusal. */
	async function run(
		action: NonNullable<typeof busy>,
		id: string,
		send: () => Promise<void>,
	): Promise<string | null> {
		setBusy(action);
		try {
			await send();
			successFeedback();
			void reload(id);
			return null;
		} catch (cause) {
			errorFeedback();
			setBusy(null);
			return errorCode(cause);
		}
	}

	const save = (chore: Chore, changes: ChoreEditChanges & { reopenSwapRequest?: boolean }) =>
		run('save', chore.id, async () => {
			const { chore: stored } = await api<{ chore: Partial<Chore> }>(
				flatPath(flat, `chores/${chore.id}`),
				{
					method: 'PATCH',
					body: { ...changes, expectedUpdatedAt: chore.updatedAt },
					memberId: flat.memberId,
				},
			);
			merge(chore.id, stored);
		});

	/** The round `chore` shows is left out: its day moves on and the next person is up. */
	const skip = (chore: Chore) =>
		run('skip', chore.id, async () => {
			const body = {
				expectedNextDueAt: chore.nextDueAt,
				expectedAssignedMemberId: chore.assignedMemberId,
			};
			const { chore: next } = await idempotent('skip', sameBody(body), (idempotencyKey) =>
				api<{ chore: Partial<Chore> }>(flatPath(flat, `chores/${chore.id}/skip`), {
					method: 'POST',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			merge(chore.id, next);
		});

	const remove = ({ id }: Chore) =>
		run('remove', id, async () => {
			try {
				await api(flatPath(flat, `chores/${id}`), { method: 'DELETE', memberId: flat.memberId });
			} catch (cause) {
				// An earlier attempt without an answer, or someone else, has already removed it.
				if (errorCode(cause) !== 'chore_not_found') throw cause;
			}
			await client.cancelQueries({ queryKey: key });
			edit((chores) => chores.filter((item) => item.id !== id));
		});

	return { save, skip, remove, reload, busy };
}
