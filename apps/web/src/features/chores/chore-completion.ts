import { isReadOnlyMode, isSessionExpired } from '@/core/http/error-codes';
import { createIdempotencyKey, shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import {
	enqueueOfflineAction,
	readOfflineQueue,
	updateOfflineQueue,
} from '@/core/offline/offline-client';
import { holdsServerReview } from '@/core/offline/offline-failure-copy';
import { createQueuedChoreCompletion } from '@/core/offline/offline-queue';
import { formatDayMonthYear, formatShortDate, parseTimestamp } from '@/core/utils/time';
import { isFar } from '@/features/chores/components/chore-dates';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import type { Chore } from './components/chore-types';

/** The occurrence a member confirms as done: the server rejects it once date or assignee moved. */
export interface ChoreOccurrence {
	id: string;
	title: string;
	nextDueAt: string;
	assignedMemberId: string | null;
}

/** Next occurrence as `POST /chores/<id>/complete` confirms it. */
interface ConfirmedChore extends Partial<Chore> {
	id: string;
	nextDueAt: string;
	assignedMemberId: string | null;
}

/** What `POST /chores/<id>/complete/undo` needs to take a completion back. */
export interface ChoreCompletionReceipt {
	completionId: string;
	previous: { nextDueAt: string; assignedMemberId: string | null; anchorAt: string };
	/** The chore as the completion left it. */
	after: { nextDueAt: string; assignedMemberId: string | null; anchorAt?: string | undefined };
}

export type ChoreCompletionOutcome =
	| { kind: 'completed'; next: ConfirmedChore | null; receipt?: ChoreCompletionReceipt | null }
	| { kind: 'queued'; queuedActionId: string }
	| { kind: 'queue_blocked' }
	| { kind: 'key_unavailable' }
	| { kind: 'not_found' }
	| { kind: 'already_completed' }
	| { kind: 'occurrence_changed' }
	| { kind: 'insert_failed' }
	| { kind: 'read_only' }
	| { kind: 'session_expired' }
	| { kind: 'failed' };

export interface ChoreCompletionContext {
	wgId: string;
	shareCode: string;
	memberId: string;
	/**
	 * Idempotency keys by occurrence (see `completionRequestKey`). A retry of the same
	 * occurrence reuses its key; the next occurrence must not replay an earlier completion.
	 */
	keys: Map<string, string>;
}

export function completionRequestKey(chore: Pick<ChoreOccurrence, 'id' | 'nextDueAt'>): string {
	return `${chore.id}:${chore.nextDueAt}`;
}

/**
 * Completes one chore occurrence. Network failures queue the completion offline with the
 * same idempotency key, so the later replay deduplicates against an attempt that did reach
 * the server. The key survives 5xx, 429 and in-flight (`idempotency_response_pending`) answers
 * for the same reason.
 *
 * `doneAt` is given when the chore was done on an earlier day than it is entered.
 */
export async function submitChoreCompletion(
	ctx: ChoreCompletionContext,
	chore: ChoreOccurrence,
	doneAt?: number,
): Promise<ChoreCompletionOutcome> {
	// Ticked off offline on another page already: once is enough, also before the queue is sent.
	const waiting = readOfflineQueue().find(
		(action) =>
			action.type === 'chore.complete' &&
			action.shareCode === ctx.shareCode &&
			action.memberId === ctx.memberId &&
			action.payload.choreId === chore.id &&
			action.payload.expectedNextDueAt === chore.nextDueAt &&
			!holdsServerReview(action),
	);
	if (waiting) return { kind: 'queued', queuedActionId: waiting.id };
	const requestKey = completionRequestKey(chore);
	const idempotencyKey = ctx.keys.get(requestKey) ?? createIdempotencyKey();
	if (!idempotencyKey) return { kind: 'key_unavailable' };
	ctx.keys.set(requestKey, idempotencyKey);
	// The tap time travels with the request and with the queued action, so a replay hours later
	// still records when the member actually did the chore.
	const tappedAt = Date.now();

	const result = await apiFetch<{
		chore?: ConfirmedChore;
		completion?: { id?: unknown; previous?: Partial<ChoreCompletionReceipt['previous']> };
	}>(
		`/api/wg/${encodeURIComponent(ctx.shareCode)}/chores/${encodeURIComponent(chore.id)}/complete`,
		{
			method: 'POST',
			memberId: ctx.memberId,
			headers: { 'Idempotency-Key': idempotencyKey },
			body: JSON.stringify({
				expectedNextDueAt: chore.nextDueAt,
				expectedAssignedMemberId: chore.assignedMemberId,
				completedAt: new Date(doneAt ?? tappedAt).toISOString(),
			}),
		},
	);

	if (result.ok) {
		ctx.keys.delete(requestKey);
		const next = result.data.chore;
		const confirmed = next?.id === chore.id && parseTimestamp(next.nextDueAt) !== null;
		const completion = result.data.completion;
		const previous = completion?.previous;
		const receipt =
			confirmed &&
			next &&
			typeof completion?.id === 'string' &&
			typeof previous?.nextDueAt === 'string' &&
			typeof previous.anchorAt === 'string' &&
			previous.assignedMemberId !== undefined
				? {
						completionId: completion.id,
						previous: {
							nextDueAt: previous.nextDueAt,
							assignedMemberId: previous.assignedMemberId,
							anchorAt: previous.anchorAt,
						},
						after: {
							nextDueAt: next.nextDueAt,
							assignedMemberId: next.assignedMemberId,
							anchorAt: next.anchorAt,
						},
					}
				: null;
		return { kind: 'completed', next: confirmed && next ? next : null, receipt };
	}

	if (result.status === 0) {
		const queuedAction = createQueuedChoreCompletion({
			wgId: ctx.wgId,
			shareCode: ctx.shareCode,
			memberId: ctx.memberId,
			idempotencyKey,
			choreId: chore.id,
			expectedNextDueAt: chore.nextDueAt,
			expectedAssignedMemberId: chore.assignedMemberId,
			completedAt: doneAt ?? tappedAt,
			now: tappedAt,
		});
		if ((await enqueueOfflineAction(queuedAction)) === 0) return { kind: 'queue_blocked' };
		// The queued action carries the key from here on.
		ctx.keys.delete(requestKey);
		return { kind: 'queued', queuedActionId: queuedAction.id };
	}

	if (shouldReleaseIdempotencyKey(result.status, result.error)) ctx.keys.delete(requestKey);
	if (result.status === 404 && result.error === 'chore_not_found') return { kind: 'not_found' };
	if (
		(result.status === 404 || result.status === 409) &&
		result.error === 'chore_already_completed'
	) {
		return { kind: 'already_completed' };
	}
	if (result.status === 409 && result.error === 'chore_occurrence_changed') {
		return { kind: 'occurrence_changed' };
	}
	if (result.error === 'completion_insert_failed') return { kind: 'insert_failed' };
	if (isReadOnlyMode(result.error)) return { kind: 'read_only' };
	if (isSessionExpired(result.error)) return { kind: 'session_expired' };
	return { kind: 'failed' };
}

export type ChoreUndoResult = 'undone' | 'unavailable' | 'failed';

/**
 * Takes a completion back while the server still allows it. A 409 means the chore moved on
 * (or the window passed) and the completion stands; anything else leaves it standing too.
 */
export async function undoChoreCompletion(
	ctx: Pick<ChoreCompletionContext, 'shareCode' | 'memberId'>,
	choreId: string,
	receipt: ChoreCompletionReceipt,
): Promise<ChoreUndoResult> {
	const result = await apiFetch<{ chore?: unknown }>(
		`/api/wg/${encodeURIComponent(ctx.shareCode)}/chores/${encodeURIComponent(choreId)}/complete/undo`,
		{
			method: 'POST',
			memberId: ctx.memberId,
			body: JSON.stringify({
				completionId: receipt.completionId,
				previous: receipt.previous,
				expectedNextDueAt: receipt.after.nextDueAt,
				expectedAssignedMemberId: receipt.after.assignedMemberId,
			}),
		},
	);
	if (result.ok) return 'undone';
	return result.status === 409 || result.status === 404 ? 'unavailable' : 'failed';
}

/**
 * Takes back a completion that is still in the offline queue. Dropping it only helps if it never
 * reached the server: a request that timed out, or a sync in flight, may have saved it. So after
 * the entry is gone the chore is read once more; if it already moved on, the completion stands
 * and cannot be undone here. Without a reachable server the drop is all there is to go on.
 */
export async function undoQueuedChoreCompletion(
	ctx: Pick<ChoreCompletionContext, 'shareCode' | 'memberId'>,
	queuedActionId: string,
	chore: ChoreOccurrence,
): Promise<ChoreUndoResult> {
	let removed = false;
	const saved = await updateOfflineQueue((actions) => {
		const queued = actions.find((action) => action.id === queuedActionId);
		// Already synced or removed elsewhere: nothing left to drop.
		if (queued?.type !== 'chore.complete') return null;
		removed = true;
		return actions.filter((action) => action.id !== queuedActionId);
	});
	if (!saved) return 'failed';
	if (!removed) return 'unavailable';
	const current = await apiFetch<{ chore?: { nextDueAt?: unknown; assignedMemberId?: unknown } }>(
		`/api/wg/${encodeURIComponent(ctx.shareCode)}/chores/${encodeURIComponent(chore.id)}`,
		{ memberId: ctx.memberId },
	);
	if (!current.ok) return 'undone';
	const saw = current.data.chore;
	const unchanged =
		typeof saw?.nextDueAt === 'string' &&
		Date.parse(saw.nextDueAt) === Date.parse(chore.nextDueAt) &&
		saw.assignedMemberId === chore.assignedMemberId;
	return unchanged ? 'undone' : 'unavailable';
}

export interface ChoreCompletionFeedback {
	/** `success` goes to a toast, `notice` and `error` to the page's message slot. */
	tone: 'success' | 'notice' | 'error';
	message: Message;
	/** An additional error toast, for failures that must not go unnoticed. */
	toast: Message | null;
	/** The confirm step is over; a failure that keeps it open lets the member retry. */
	done: boolean;
	/** The plan has to be read again to show the server's state. */
	reload: boolean;
}

const SAVE_FAILED: Message = { key: 'chores.completion.saveFailed' };

function saveFailed(detail: Message['key']): Message {
	return {
		key: 'common.errors.withSubject',
		values: { subject: SAVE_FAILED, detail: { key: detail } },
	};
}

export const CHORE_COMPLETION_COPY = {
	keyUnavailable: { key: 'chores.completion.keyUnavailable' },
	queueBlocked: { key: 'chores.completion.queueBlocked' },
	queueBlockedToast: { key: 'chores.completion.queueBlockedToast' },
	notFound: { key: 'chores.completion.notFound' },
	alreadyCompleted: { key: 'chores.completion.alreadyCompleted' },
	occurrenceChanged: { key: 'chores.completion.occurrenceChanged' },
	insertFailed: { key: 'chores.completion.insertFailed' },
	readOnly: saveFailed('common.errors.readOnly'),
	sessionExpired: saveFailed('common.errors.sessionExpired'),
	failed: saveFailed('common.errors.retry'),
} as const satisfies Record<string, Message>;

/** The member who is up next; `isSelf` marks the viewer, so views can say "you" instead of the name. */
export interface NextAssignee {
	name: string;
	isSelf: boolean;
}

function choreCompletedMessage(
	title: string,
	next: ConfirmedChore | null,
	nextAssignee: NextAssignee | undefined,
	zone: string,
	locale: Locale,
): Message {
	if (!next) return { key: 'chores.completion.doneUnconfirmed', values: { title } };
	const far = isFar(new Date(next.nextDueAt));
	const date = (far ? formatDayMonthYear : formatShortDate)(next.nextDueAt, zone, locale);
	if (!nextAssignee?.name) {
		return { key: 'chores.completion.doneUnassigned', values: { title, date } };
	}
	return {
		key: 'chores.completion.doneNext',
		values: {
			title,
			date,
			assignee: nextAssignee.isSelf ? 'self' : 'other',
			name: nextAssignee.name,
		},
	};
}

/** What the member sees for an outcome; the start page and the cleaning plan share it. */
export function choreCompletionFeedback(
	outcome: ChoreCompletionOutcome,
	chore: Pick<ChoreOccurrence, 'title'>,
	lookupAssignee: (memberId: string | null) => NextAssignee | undefined,
	zone: string,
	locale: Locale = 'de',
): ChoreCompletionFeedback {
	const copy = CHORE_COMPLETION_COPY;
	const error = (message: Message, done: boolean, reload: boolean, toast: Message | null = null) =>
		({ tone: 'error', message, toast, done, reload }) as const;
	switch (outcome.kind) {
		case 'completed':
			return {
				tone: 'success',
				message: choreCompletedMessage(
					chore.title,
					outcome.next,
					outcome.next ? lookupAssignee(outcome.next.assignedMemberId) : undefined,
					zone,
					locale,
				),
				toast: null,
				done: true,
				reload: true,
			};
		case 'queued':
			return {
				tone: 'notice',
				message: { key: 'chores.completion.queued', values: { title: chore.title } },
				toast: null,
				done: true,
				reload: false,
			};
		case 'already_completed':
			return {
				tone: 'notice',
				message: copy.alreadyCompleted,
				toast: null,
				done: true,
				reload: true,
			};
		case 'key_unavailable':
			return error(copy.keyUnavailable, false, false);
		case 'queue_blocked':
			return error(copy.queueBlocked, false, false, copy.queueBlockedToast);
		case 'not_found':
			return error(copy.notFound, true, true, copy.notFound);
		case 'occurrence_changed':
			return error(copy.occurrenceChanged, true, true);
		case 'insert_failed':
			return error(copy.insertFailed, false, true, copy.insertFailed);
		case 'read_only':
			return error(copy.readOnly, false, false, copy.readOnly);
		case 'session_expired':
			return error(copy.sessionExpired, false, false, copy.sessionExpired);
		case 'failed':
			return error(copy.failed, false, false, copy.failed);
	}
}
