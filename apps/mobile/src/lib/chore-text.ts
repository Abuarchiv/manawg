import { CHORE_INTERVAL_MAX_DAYS, CHORE_INTERVAL_MAX_MONTHS } from '@/features/chores/chore-limits';
import { calendarDayDistance, getChoreStatus } from '@/features/chores/chore-status';
import { formatChoreCadence } from '@/features/chores/components/chore-cadence';
import type { Chore } from '@/features/chores/components/chore-types';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { shortDay } from '~/lib/day-label';
import { locale, type useT } from '~/lib/i18n';

type Translate = ReturnType<typeof useT>;

const weekday = dateTimeFormat(locale, { weekday: 'long', timeZone: 'Europe/Berlin' });

/** The weekday where it is clear which one, else the date. */
export function rowDay(iso: string): string {
	const days = calendarDayDistance(iso, Date.now()) ?? 0;
	const date = new Date(iso);
	return Math.abs(days) < 7 && !Number.isNaN(date.getTime()) ? weekday.format(date) : shortDay(iso);
}

/**
 * The second half of a row's detail line: since when a late chore waits, else its rhythm where
 * the day already stands beside it (`dated`) or it is due today, else the day.
 */
export function choreWhen(chore: Chore, dated: boolean, t: Translate): string {
	const { state, label } = getChoreStatus(chore.nextDueAt);
	if (state === 'overdue') return t('chores.row.since', { day: rowDay(chore.nextDueAt) });
	if (state === 'due' || dated) return cadenceText(chore, t);
	return label.key === 'chores.status.inDays' ? rowDay(chore.nextDueAt) : t(label);
}

type Unit = 'days' | 'weeks' | 'months';
export type Cadence = { count: number; unit: Unit };

/** The limits of the API; weeks are stored as days. */
export const CADENCE_MAX: Record<Unit, number> = {
	days: CHORE_INTERVAL_MAX_DAYS,
	weeks: Math.floor(CHORE_INTERVAL_MAX_DAYS / 7),
	months: CHORE_INTERVAL_MAX_MONTHS,
};

/** „jede Woche“, „alle 3 Tage“: fits into a sentence and stands alone. */
export function everyText({ count, unit }: Cadence, t: Translate): string {
	if (unit === 'days')
		return count === 1 ? t('native.choreEachDay') : t('native.everyDays', { count });
	if (unit === 'weeks') {
		return count === 1 ? t('native.choreEachWeek') : t('native.everyWeeks', { count });
	}
	return count === 1 ? t('native.choreEachMonth') : t('native.choreEveryMonths', { count });
}

/** The fields of the API for a rhythm. */
export function cadenceFields({ count, unit }: Cadence) {
	return unit === 'months'
		? ({ intervalDays: count, recurrenceType: 'months' } as const)
		: ({ intervalDays: unit === 'weeks' ? count * 7 : count, recurrenceType: 'days' } as const);
}

export function cadenceText(
	{ intervalDays, recurrenceType }: Pick<Chore, 'intervalDays' | 'recurrenceType'>,
	t: Translate,
): string {
	const known = formatChoreCadence(intervalDays, recurrenceType);
	// The catalog abbreviates its counted rhythms; a phone row has room for the whole word.
	if (!known.values) return t(known);
	return everyText(cadenceOf({ intervalDays, recurrenceType }), t);
}

/** The rhythm of a chore as the form offers it: whole weeks count as weeks. */
export function cadenceOf({
	intervalDays,
	recurrenceType,
}: Pick<Chore, 'intervalDays' | 'recurrenceType'>): Cadence {
	if (recurrenceType === 'months') return { count: intervalDays, unit: 'months' };
	return intervalDays % 7 === 0
		? { count: intervalDays / 7, unit: 'weeks' }
		: { count: intervalDays, unit: 'days' };
}
