import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type {
	CalendarEvent,
	CreateEventPayload,
	UpdateEventPayload,
} from '@/features/events/calendar-page-model';
import { eventSaveError, eventUpdateError } from '@/features/events/event-save-errors';
import type { Message } from '@/shared/i18n/message';
import { ApiError, api } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { sameBody } from '~/lib/idempotent';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

type Refusal = { code: string; text: ReturnType<typeof writeError> };

const SUBJECT = {
	save: { key: 'events.errors.saveSubject' },
	update: { key: 'events.errors.updateSubject' },
	change: { key: 'events.errors.changeSubject' },
	delete: { key: 'events.errors.deleteSubject' },
} satisfies Record<string, Message>;

/**
 * Writes to the calendar of the flat. An event shows once the server has it, as a date the others
 * plan with. Each call answers with null when it worked, else with what to say.
 */
export function useEventActions() {
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const [busy, setBusy] = useState(false);

	const reload = () => client.invalidateQueries({ queryKey: flatKey(flat, 'events') });

	async function run(
		subject: Message,
		send: () => Promise<unknown>,
		refusal = eventSaveError,
	): Promise<Refusal | null> {
		setBusy(true);
		try {
			await send();
			successFeedback();
			// The sheet leaves for a list that has it. It stays busy until then.
			await reload();
			return null;
		} catch (cause) {
			errorFeedback();
			const { status, code } =
				cause instanceof ApiError ? cause : { status: 0, code: 'unexpected_error' };
			// The form goes on with the newer version.
			if (code === 'event_changed') await reload();
			else void reload();
			setBusy(false);
			return { code, text: writeError(code, refusal(subject, { status, error: code })) };
		}
	}

	const create = (body: CreateEventPayload) =>
		run(SUBJECT.save, () =>
			idempotent('create', sameBody(body), (idempotencyKey) =>
				api(flatPath(flat, 'events'), {
					method: 'POST',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			),
		);

	const update = ({ id }: CalendarEvent, body: UpdateEventPayload) =>
		run(
			SUBJECT.update,
			() => api(flatPath(flat, `events/${id}`), { method: 'PATCH', body, memberId: flat.memberId }),
			eventUpdateError,
		);

	/** One date of a series: with values it becomes an event of its own, without it is off. */
	const changeDate = (
		{ id }: CalendarEvent,
		occurrenceStartsAt: string,
		values: Omit<UpdateEventPayload, 'recurrence'> | null,
	) => {
		const body = values
			? { action: 'detach', occurrenceStartsAt, ...values }
			: { action: 'cancel', occurrenceStartsAt };
		return run(
			SUBJECT.change,
			() =>
				idempotent(`date:${id}`, sameBody(body), (idempotencyKey) =>
					api(flatPath(flat, `events/${id}/occurrence`), {
						method: 'POST',
						body,
						memberId: flat.memberId,
						idempotencyKey,
					}),
				),
			values ? eventUpdateError : eventSaveError,
		);
	};

	const remove = ({ id }: CalendarEvent) =>
		run(SUBJECT.delete, async () => {
			try {
				await api(flatPath(flat, `events/${id}`), { method: 'DELETE', memberId: flat.memberId });
			} catch (cause) {
				// An earlier attempt without an answer, or somebody else, has removed it already.
				if (!(cause instanceof ApiError && cause.code === 'event_not_found')) throw cause;
			}
		});

	return { create, update, changeDate, remove, busy };
}
