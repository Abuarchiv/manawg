import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isNetworkError } from '@/core/http/error-codes';
import type { AbsenceInput } from '@/features/chores/absence';
import { absenceSaveErrorMessage, choreActionErrorMessage } from '@/features/chores/chore-errors';
import type { Message } from '@/shared/i18n/message';
import { ApiError, api } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import type { IdempotentRequest } from '~/lib/idempotent';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

type Answer<T> = { data: T } | { refusal: ReturnType<typeof writeError> };

function removeError({ status, code }: ApiError): Message {
	if (status === 403) return { key: 'chores.absence.removeForbidden' };
	return {
		key: isNetworkError(code, status)
			? 'chores.absence.removeNetwork'
			: 'chores.absence.removeFailed',
	};
}

/** Writes who is away. Each call answers with what the server said, or with what to say instead. */
export function useAbsenceActions() {
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const [busy, setBusy] = useState(false);

	/** Who is away also decides whose chores need somebody, in the plan and on the start page. */
	const reload = () =>
		Promise.all(
			['absences', 'chores', 'dashboard'].map((resource) =>
				client.invalidateQueries({ queryKey: flatKey(flat, resource) }),
			),
		);

	async function run<T>(
		send: () => Promise<T>,
		refusal: (error: ApiError) => Message,
	): Promise<Answer<T>> {
		setBusy(true);
		try {
			const data = await send();
			successFeedback();
			// The sheet leaves for a list that has it. It stays busy until then.
			await reload();
			return { data };
		} catch (cause) {
			errorFeedback();
			void reload();
			setBusy(false);
			const error = cause instanceof ApiError ? cause : new ApiError(0, 'unexpected_error');
			return { refusal: writeError(error.code, refusal(error)) };
		}
	}

	const add = (
		request: IdempotentRequest<Pick<AbsenceInput, 'memberId' | 'startDate' | 'endDate' | 'reason'>>,
	) =>
		run(
			() =>
				idempotent('add', request, (idempotencyKey, body) =>
					api<{ absence: Omit<AbsenceInput, 'memberName'> }>(flatPath(flat, 'absences'), {
						method: 'POST',
						body,
						memberId: flat.memberId,
						idempotencyKey,
					}),
				),
			({ code }) => absenceSaveErrorMessage(code),
		);

	/** Writes other days and another reason; sent twice it writes the same again. */
	const change = (id: string, body: Pick<AbsenceInput, 'startDate' | 'endDate' | 'reason'>) =>
		run(
			() =>
				api<{ absence: Omit<AbsenceInput, 'memberName'> }>(flatPath(flat, `absences/${id}`), {
					method: 'PATCH',
					body,
					memberId: flat.memberId,
				}),
			({ code }) =>
				code === 'absence_not_found'
					? { key: 'chores.absence.gone' }
					: absenceSaveErrorMessage(code),
		);

	const remove = (id: string) =>
		run(async () => {
			try {
				await api(flatPath(flat, `absences/${id}`), {
					method: 'DELETE',
					memberId: flat.memberId,
				});
			} catch (cause) {
				// An earlier attempt without an answer, or somebody else, has removed it already.
				if (!(cause instanceof ApiError && cause.code === 'absence_not_found')) throw cause;
			}
		}, removeError).finally(() => setBusy(false));

	/** Gives chores that fall into the own absence to flatmates; asking twice hands over once. */
	const handOver = (id: string, handovers: { choreId: string; toMemberId: string }[]) =>
		run(
			() =>
				api<{ handedOver: string[]; skipped: string[] }>(
					flatPath(flat, `absences/${id}/handover`),
					{ method: 'POST', body: { handovers }, memberId: flat.memberId },
				),
			({ code, status }) =>
				choreActionErrorMessage({ key: 'chores.errors.handoverSubject' }, { error: code, status }),
		);

	return { add, change, remove, handOver, busy };
}
