import { isSessionExpired } from '@/core/http/error-codes';
import { createIdempotencyKey, isIdempotencyKey } from '@/core/http/idempotency-key';
import { isRecord } from '@/core/utils/is-record';
import { createQueuedShoppingUpdate } from './offline-action-builders';
import {
	type FailureState,
	holdsImageReview,
	holdsServerReview,
	IMAGE_REMOVED_STATE,
	noteState,
	requestFailureState,
	withFailureState,
} from './offline-failure-copy';
import { isPendingImageToken } from './offline-images';
import { type OfflineAction, serializeOfflineAction } from './offline-queue';
import { REVIEW_REQUIRED_STATE, readOfflineQueue, replayWindowReviewError } from './offline-store';

/** How a replay attempt is judged: which outcomes count as synced, retried or held for review. */

export function sameOfflineAction(left: OfflineAction, right: OfflineAction): boolean {
	return serializeOfflineAction(left) === serializeOfflineAction(right);
}

export function needsReviewAfterRequest(current: OfflineAction, snapshot: OfflineAction): boolean {
	return (
		JSON.stringify(current.payload) !== JSON.stringify(snapshot.payload) ||
		current.idempotencyKey !== snapshot.idempotencyKey
	);
}

/**
 * Merges `patch` into the payload of a queued action. The server replays by idempotency key only,
 * so an action that already went out once may be stored under its old payload: it is held for
 * review instead of being resent with the edit.
 */
export function editQueuedPayload(
	action: OfflineAction,
	patch: Record<string, unknown>,
): OfflineAction {
	const edited = { ...action, payload: { ...action.payload, ...patch } };
	// An image problem or a photo still waiting for its upload means the request never went out.
	const imageUrl = action.payload.imageUrl;
	const neverSent =
		holdsImageReview(action) || (typeof imageUrl === 'string' && isPendingImageToken(imageUrl));
	return action.lastAttemptAt && !neverSent
		? withFailureState(edited, REVIEW_REQUIRED_STATE)
		: edited;
}

export function mergeSyncOutcomes(
	current: OfflineAction[],
	outcomes: Map<string, { snapshot: OfflineAction; retry?: OfflineAction; reviewOnEdit?: boolean }>,
	reviewIds: Set<string>,
): OfflineAction[] {
	return current.flatMap((action) => {
		const outcome = outcomes.get(action.id);
		if (!outcome || !sameOfflineAction(action, outcome.snapshot)) {
			if (outcome?.reviewOnEdit && needsReviewAfterRequest(action, outcome.snapshot)) {
				reviewIds.add(action.id);
			}
			return [action];
		}
		return outcome.retry ? [outcome.retry] : [];
	});
}

export function getRecurringAdvancePayload(
	action: OfflineAction,
): { id: string; expectedNextDueAt?: string } | null {
	if (action.type !== 'expense.create') return null;
	const recurringExpenseId = action.payload.recurringExpenseId;
	if (typeof recurringExpenseId !== 'string') return null;
	const expectedNextDueAt = action.payload.expectedRecurringNextDueAt;
	if (typeof expectedNextDueAt !== 'string') return null;
	return {
		id: recurringExpenseId,
		expectedNextDueAt,
	};
}

export function createRecurringAdvanceRetry(
	action: OfflineAction,
	now: number,
): OfflineAction | null {
	const payload = getRecurringAdvancePayload(action);
	if (!payload) return null;
	const idempotencyKey = createIdempotencyKey();
	return {
		id: `recurring-advance:${action.shareCode}:${payload.id}`,
		...(idempotencyKey ? { idempotencyKey } : {}),
		type: 'recurring.advance',
		shareCode: action.shareCode,
		...(action.wgId ? { wgId: action.wgId } : {}),
		memberId: action.memberId,
		createdAt: new Date(now).toISOString(),
		payload: {
			recurringExpenseId: payload.id,
			...(payload.expectedNextDueAt
				? { expectedRecurringNextDueAt: payload.expectedNextDueAt }
				: {}),
		},
		attempts: 1,
		lastAttemptAt: new Date(now).toISOString(),
		...noteState('recurringAdvance'),
	};
}

/**
 * The tick for an item that was added, then ticked off while its add waited in the queue. If the
 * server had stored the add already, it answers with the item as it was, still open: the tick then
 * goes out on its own.
 */
export function boughtTickAfterReplay(action: OfflineAction, data: unknown): OfflineAction | null {
	if (action.type !== 'shopping.create' || action.payload.bought !== true) return null;
	const item = isRecord(data) && isRecord(data.item) ? data.item : null;
	if (!item || item.boughtAt !== null) return null;
	if (typeof item.id !== 'string' || typeof item.updatedAt !== 'string') return null;
	const idempotencyKey = createIdempotencyKey();
	if (!idempotencyKey || !action.wgId) return null;
	return createQueuedShoppingUpdate({
		wgId: action.wgId,
		shareCode: action.shareCode,
		memberId: action.memberId,
		idempotencyKey,
		itemId: item.id,
		name: String(action.payload.name ?? ''),
		bought: true,
		expectedUpdatedAt: item.updatedAt,
		expectedBoughtAt: null,
		now: Date.parse(action.createdAt),
	});
}

export function backfillIdempotencyKey(action: OfflineAction): OfflineAction {
	if (isIdempotencyKey(action.idempotencyKey)) return action;
	const idempotencyKey = createIdempotencyKey();
	return idempotencyKey ? { ...action, idempotencyKey } : action;
}

export function isRecurringAlreadyAdvanced(res: { status: number; error: string }): boolean {
	return res.status === 409 && res.error === 'recurring_expense_already_advanced';
}

export function isChoreAlreadyCompleted(
	action: OfflineAction,
	res: { status: number; error: string },
): boolean {
	return (
		action.type === 'chore.complete' &&
		res.status === 409 &&
		res.error === 'chore_already_completed'
	);
}

/** The item is already on the open list (e.g. a housemate added it): the goal is met. */
export function isShoppingAlreadyOnList(
	action: OfflineAction,
	res: { status: number; error: string },
): boolean {
	return (
		action.type === 'shopping.create' &&
		res.status === 409 &&
		res.error === 'shopping_item_duplicate'
	);
}

/**
 * The server answered and will answer the same way again, so replaying changes
 * nothing: only transport failures (0), timeouts (408), Too Early (425) and the
 * rate limit (429) are worth another attempt. 409 conflicts are handled before
 * this and count as done.
 */
export function isTerminalReplayStatus(status: number): boolean {
	return status >= 400 && status < 500 && status !== 408 && status !== 425 && status !== 429;
}

export function needsManualOfflineResolution(action: OfflineAction): boolean {
	if (replayWindowReviewError(action)) return true;
	if (holdsServerReview(action)) return true;
	return typeof action.payload.imageUrl === 'string' && holdsImageReview(action);
}

/** The state a failed pending-image upload records, or null for errors of another kind. */
export function pendingImageUploadFailure(err: unknown): FailureState | null {
	if (!(err instanceof Error)) return null;
	const match = /^(sign|upload)-failed:(\d+)(?::(.+))?$/.exec(err.message);
	if (!match) return null;
	if (match[3] === 'image_removed') return IMAGE_REMOVED_STATE;
	if (match[3] === 'member_context_changed') return noteState('reauth');
	const status = Number(match[2]);
	// A rejected signing request repeats on every replay. A failed storage PUT does not: a 4xx
	// there, such as an expired signed URL, is fixed by signing again.
	const hold =
		match[1] === 'sign' && isTerminalReplayStatus(status) && !isSessionExpired(match[3] ?? null);
	return requestFailureState(status, match[3], hold);
}

/**
 * True when the server clearly turned the entry down. Any other entry that went out once may be
 * stored already, and changing it then would store it twice.
 */
export function wasRefused(entry: OfflineAction): boolean {
	return entry.lastErrorMessage?.key === 'offline.state.serverCheck';
}

/** A photo still waiting for its upload means the entry itself never went out. */
export function neverSent({ lastAttemptAt, payload }: OfflineAction): boolean {
	const { imageUrl } = payload;
	return !lastAttemptAt || (typeof imageUrl === 'string' && isPendingImageToken(imageUrl));
}

/**
 * Why the changes to a waiting entry cannot replace it, or null when they can. The queue goes out
 * when a page opens, so by the time a form is saved its entry may be `sent`, or `unclear`: tried,
 * still waiting and perhaps stored.
 */
export function queueEditBlock(id: string): 'sent' | 'unclear' | null {
	const entry = readOfflineQueue().find((item) => item.id === id);
	if (!entry) return 'sent';
	return wasRefused(entry) || neverSent(entry) ? null : 'unclear';
}
