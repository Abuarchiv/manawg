import type { Message } from '@/shared/i18n/message';
import type { RecurrenceType } from './chore-types';

const NAMED_CADENCE: Record<RecurrenceType, Partial<Record<number, Message['key']>>> = {
	days: { 1: 'chores.cadence.daily', 7: 'chores.cadence.weekly' },
	months: {
		1: 'chores.cadence.monthly',
		6: 'chores.cadence.halfYearly',
		12: 'chores.cadence.yearly',
	},
};

/** Rhythms the form offers. Full weeks keep their weekday; the months follow the calendar. */
export const CADENCE_PRESETS: ReadonlyArray<readonly [interval: number, type: RecurrenceType]> = [
	[1, 'days'],
	[2, 'days'],
	[3, 'days'],
	[7, 'days'],
	[10, 'days'],
	[14, 'days'],
	[21, 'days'],
	[28, 'days'],
	[1, 'months'],
	[2, 'months'],
	[3, 'months'],
	[6, 'months'],
	[12, 'months'],
];

/** Rhythm of a chore: a named one when it matches, else "every N days" or "every N months". */
export function formatChoreCadence(interval: number, type: RecurrenceType): Message {
	if (interval <= 0) return { key: 'chores.cadence.oneOff' };
	const named = NAMED_CADENCE[type][interval];
	if (named) return { key: named };
	return {
		key: type === 'months' ? 'chores.cadence.everyMonths' : 'chores.cadence.everyDays',
		values: { count: interval },
	};
}

/** The catalog keeps rhythms lowercase for the middle of a line; alone they start with a capital. */
export const capitalised = (text: string): string =>
	text.charAt(0).toLocaleUpperCase() + text.slice(1);
