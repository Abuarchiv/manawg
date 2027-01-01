import { dayKeyOf } from '@/core/utils/flat-day';
import { DEFAULT_DURATION_MS } from './event-recurrence';

export const DISPATCH_BATCH_SIZE = 10;

export type EventReminderCopy = 'today' | 'tomorrow';

export function startsInReminderWindow(
	occurrence: { startsAt: string },
	start: Date,
	end: Date,
): boolean {
	const startsAt = Date.parse(occurrence.startsAt);
	return startsAt >= start.getTime() && startsAt <= end.getTime();
}

export function reminderCopyForOccurrence(
	occurrence: { startsAt: string; endsAt: string | null; allDay: boolean },
	now: Date,
	todayStart: Date,
	tomorrowStart: Date,
	tomorrowEnd: Date,
	zone: string,
): EventReminderCopy | null {
	const startMs = Date.parse(occurrence.startsAt);
	if (!Number.isFinite(startMs)) return null;
	if (occurrence.allDay) {
		const endMs = Date.parse(occurrence.endsAt ?? occurrence.startsAt);
		if (!Number.isFinite(endMs)) return null;
		// Stored as UTC days, compared with the flat's today and tomorrow.
		const first = new Date(startMs).toISOString().slice(0, 10);
		const last = new Date(endMs).toISOString().slice(0, 10);
		if (first === dayKeyOf(tomorrowStart, zone)) return 'tomorrow';
		const today = dayKeyOf(todayStart, zone);
		return first <= today && last >= today ? 'today' : null;
	}
	if (startsInReminderWindow(occurrence, tomorrowStart, tomorrowEnd)) return 'tomorrow';

	const endMs = occurrence.endsAt ? Date.parse(occurrence.endsAt) : startMs + DEFAULT_DURATION_MS;
	return startMs < tomorrowStart.getTime() && Number.isFinite(endMs) && endMs > now.getTime()
		? 'today'
		: null;
}

export async function processReminderBatches<T>(
	items: readonly T[],
	claim: (item: T) => Promise<boolean>,
	dispatch: (item: T) => Promise<{ sent: number; failures?: readonly unknown[] }>,
	release: (item: T) => Promise<void>,
	shouldStop: () => boolean = () => false,
): Promise<{ sent: number; failed: number; stopped?: true }> {
	let sent = 0;
	let failedCount = 0;
	for (let index = 0; index < items.length; index += DISPATCH_BATCH_SIZE) {
		// Checked before any claim, so a stop never leaves a claim half-taken.
		if (shouldStop()) return { sent, failed: failedCount, stopped: true };
		const pending: T[] = [];
		try {
			for (const item of items.slice(index, index + DISPATCH_BATCH_SIZE)) {
				if (await claim(item)) pending.push(item);
			}
		} catch (error) {
			await Promise.all(pending.map(release));
			throw error;
		}
		const results = await Promise.allSettled(pending.map(dispatch));
		const retry: T[] = [];
		for (const [resultIndex, item] of pending.entries()) {
			const result = results[resultIndex];
			if (result?.status === 'rejected') {
				retry.push(item);
				failedCount += 1;
			} else if (result?.status === 'fulfilled') {
				if ((result.value.failures?.length ?? 0) > 0) {
					retry.push(item);
					failedCount += 1;
				} else if (result.value.sent === 0) {
					retry.push(item);
				} else {
					sent += 1;
				}
			}
		}
		await Promise.all(retry.map(release));
	}
	return { sent, failed: failedCount };
}
