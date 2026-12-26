import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { createIdempotentSender } from '~/lib/idempotent';

/** One sender per screen, so a repeated tap finds the attempt that got no answer. */
export function useIdempotent() {
	const [send] = useState(() => createIdempotentSender(randomUUID));
	return send;
}
