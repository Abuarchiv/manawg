import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { mutationError } from '@/core/http/error-codes';
import type { Chore, ChoreListResponse } from '@/features/chores/components/chore-types';
import type { Message, MessageKey } from '@/shared/i18n/message';
import { useSnackbar } from '~/components/snackbar';
import { api, errorCode } from '~/lib/api';
import { shortDay } from '~/lib/day-label';
import { errorFeedback, successFeedback, tapFeedback } from '~/lib/haptics';
import { type NativeKey, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { usePeople } from '~/lib/people';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

type CompleteResponse = {
	chore: Pick<Chore, 'nextDueAt' | 'assignedMemberId'>;
	completion?: {
		id: string;
		previous: { nextDueAt: string; assignedMemberId: string | null; anchorAt: string };
	};
};

// `MessageKey` lists the web catalog only; the native texts sit in the same one at runtime.
const FAILED = 'native.choreFailed' satisfies NativeKey as string as MessageKey;
/** The tick stays visible this long before the chore moves on to the next person. */
const TICK_MS = 450;

function completionError(code: string, title: string): Message {
	const subject: Message = { key: FAILED, values: { title } };
	return mutationError(
		subject,
		code,
		{
			chore_already_completed: { key: 'chores.completion.alreadyCompleted' },
			chore_occurrence_changed: { key: 'chores.completion.occurrenceChanged' },
			completion_insert_failed: { key: 'chores.completion.insertFailed' },
		},
		{ key: 'chores.errors.sentence', values: { subject } },
	);
}

/** Completes a chore and offers to undo it; `doneIds` are the chores whose tick is on screen. */
export function useCompleteChore() {
	const t = useT();
	const flat = useFlat();
	const client = useQueryClient();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const { find } = usePeople();
	const [doneIds, setDoneIds] = useState<ReadonlySet<string>>(new Set());

	const reload = () =>
		Promise.all([
			client.invalidateQueries({ queryKey: flatKey(flat, 'chores') }),
			client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') }),
		]);

	function doneText(title: string, next: CompleteResponse['chore']): string {
		const date = shortDay(next.nextDueAt, flat.timeZone);
		const assignee = find(next.assignedMemberId);
		if (!assignee) return t('chores.completion.doneUnassigned', { title, date });
		return t('chores.completion.doneNext', {
			title,
			date,
			name: assignee.name,
			assignee: assignee.id === flat.memberId ? 'self' : 'other',
		});
	}

	/** Null when it worked, else the code of the refusal, which is on screen already. */
	async function complete(chore: Chore): Promise<string | null> {
		if (doneIds.has(chore.id)) return null;
		setDoneIds((ids) => new Set(ids).add(chore.id));
		tapFeedback();
		const body = {
			expectedNextDueAt: chore.nextDueAt,
			expectedAssignedMemberId: chore.assignedMemberId,
		};
		try {
			const [result] = await Promise.all([
				idempotent(chore.id, sameBody(body), (idempotencyKey) =>
					api<CompleteResponse>(flatPath(flat, `chores/${chore.id}/complete`), {
						method: 'POST',
						body: { ...body, completedAt: new Date().toISOString() },
						memberId: flat.memberId,
						idempotencyKey,
					}),
				).then((answer) => {
					successFeedback();
					return answer;
				}),
				new Promise((resolve) => setTimeout(resolve, TICK_MS)),
			]);
			client.setQueryData<ChoreListResponse>(
				flatKey(flat, 'chores'),
				(data) =>
					data && {
						...data,
						chores: data.chores.map((item) =>
							item.id === chore.id ? { ...item, ...result.chore } : item,
						),
					},
			);
			show({
				text: doneText(chore.title, result.chore),
				...(result.completion
					? { action: { label: t('shell.ui.undo'), onPress: () => void undo(chore, result) } }
					: {}),
			});
			return null;
		} catch (error) {
			const code = errorCode(error);
			errorFeedback();
			show({ text: t(completionError(code, chore.title)) });
			return code;
		} finally {
			setDoneIds((ids) => new Set([...ids].filter((id) => id !== chore.id)));
			void reload();
		}
	}

	async function undo(chore: Chore, { chore: next, completion }: CompleteResponse) {
		if (!completion) return;
		try {
			await api(flatPath(flat, `chores/${chore.id}/complete/undo`), {
				method: 'POST',
				memberId: flat.memberId,
				body: {
					completionId: completion.id,
					previous: completion.previous,
					expectedNextDueAt: next.nextDueAt,
					expectedAssignedMemberId: next.assignedMemberId,
				},
			});
			show({ text: t('chores.completion.undone', { title: chore.title }) });
		} catch {
			errorFeedback();
			show({ text: t('chores.completion.undoFailed') });
		} finally {
			void reload();
		}
	}

	return { complete, doneIds };
}
