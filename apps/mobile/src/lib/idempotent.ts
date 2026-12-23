import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { ApiError } from '~/lib/api-errors';

/** What identifies a write, and the body to send for it the first time. */
export type IdempotentRequest<B> = { fingerprint: string; body: B };

/**
 * Sends a write under an idempotency key that survives an unanswered attempt: the same request
 * tapped again after a lost connection replays on the server instead of being stored twice. The
 * repeat sends the body of the first attempt again. Parts of a body that depend on loaded data
 * stay out of the fingerprint, because they may change between the two taps.
 */
export function createIdempotentSender(createKey: () => string) {
	const pending = new Map<string, PendingIdempotentRequest & { body: unknown }>();

	return async <B, T>(
		slot: string,
		request: IdempotentRequest<B>,
		send: (key: string, body: B) => Promise<T>,
	): Promise<T> => {
		const earlier = pending.get(slot);
		const body = earlier?.fingerprint === request.fingerprint ? (earlier.body as B) : request.body;
		const key = resolveIdempotencyKey(earlier, request.fingerprint, createKey) ?? createKey();
		pending.set(slot, { fingerprint: request.fingerprint, key, body });
		try {
			const result = await send(key, body);
			pending.delete(slot);
			return result;
		} catch (error) {
			if (error instanceof ApiError && shouldReleaseIdempotencyKey(error.status, error.code)) {
				pending.delete(slot);
			}
			throw error;
		}
	};
}

/** A request that is fully described by its body. */
export function sameBody<B>(body: B): IdempotentRequest<B> {
	return { fingerprint: JSON.stringify(body), body };
}
