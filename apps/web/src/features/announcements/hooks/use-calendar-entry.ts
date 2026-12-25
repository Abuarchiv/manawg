import { useRef } from 'react';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { type Appointment, appointmentEvent } from '@/features/announcements/appointment';

/** Puts an appointment from the board into the calendar of the flat; false when it did not get there. */
export function useCalendarEntry(shareCode: string, memberId: string) {
	const pendingRef = useRef<PendingIdempotentRequest | null>(null);
	return async (text: string, appointment: Appointment): Promise<boolean> => {
		const body = JSON.stringify(appointmentEvent(text, appointment));
		const key = resolveIdempotencyKey(pendingRef.current, body);
		if (!key) return false;
		pendingRef.current = { fingerprint: body, key };
		const res = await apiFetch(`/api/wg/${encodeURIComponent(shareCode)}/events`, {
			method: 'POST',
			memberId,
			headers: { 'Idempotency-Key': key },
			body,
		});
		if (res.ok || shouldReleaseIdempotencyKey(res.status, res.error)) pendingRef.current = null;
		return res.ok;
	};
}
