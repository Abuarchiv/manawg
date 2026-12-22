import { randomUUID } from 'expo-crypto';
import { useCallback, useRef } from 'react';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { ApiError } from '~/lib/api';

/**
 * Sends a write under an idempotency key that survives an unanswered attempt: the same request
 * tapped again after a lost connection replays on the server instead of being stored twice.
 */
export function useIdempotent() {
	const pending = useRef(new Map<string, PendingIdempotentRequest>());

	return useCallback(
		async <T>(slot: string, fingerprint: string, send: (key: string) => Promise<T>): Promise<T> => {
			const key =
				resolveIdempotencyKey(pending.current.get(slot), fingerprint, randomUUID) ?? randomUUID();
			pending.current.set(slot, { fingerprint, key });
			try {
				const result = await send(key);
				pending.current.delete(slot);
				return result;
			} catch (error) {
				if (error instanceof ApiError && shouldReleaseIdempotencyKey(error.status, error.code)) {
					pending.current.delete(slot);
				}
				throw error;
			}
		},
		[],
	);
}
