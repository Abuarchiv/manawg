import { isSameDay } from '@/features/events/event-display';

const EVENING = 19;

/**
 * Start a new event is offered: today the next full hour of the waking day, on any other day the
 * evening, when a flat is at home. Late at night today is over, so it is tomorrow evening.
 */
export function suggestedStart(day: Date, now = new Date()): Date {
	const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), EVENING);
	if (!isSameDay(day, now)) return start;
	if (now.getHours() >= 23) start.setDate(start.getDate() + 1);
	else start.setHours(Math.max(now.getHours() + 1, 9));
	return start;
}
