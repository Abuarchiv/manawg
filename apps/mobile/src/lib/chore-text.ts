import { CHORE_INTERVAL_MAX_DAYS, CHORE_INTERVAL_MAX_MONTHS } from '@/features/chores/chore-limits';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { formatChoreCadence } from '@/features/chores/components/chore-cadence';
import type { Chore } from '@/features/chores/components/chore-types';
import { shortDay } from '~/lib/day-label';
import type { useT } from '~/lib/i18n';

type Translate = ReturnType<typeof useT>;

/** Up to a week ahead people count days, after that they look for the date. */
export function choreDueText(nextDueAt: string, t: Translate): string {
	const days = calendarDayDistance(nextDueAt, Date.now());
	if (days === null) return t('home.due.checkDate');
	if (days < 0) return t('home.due.overdue', { count: -days });
	if (days === 0) return t('home.due.today');
	if (days === 1) return t('chores.status.tomorrow');
	return days > 7 ? shortDay(nextDueAt) : t('home.due.inDays', { count: days });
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
	if (recurrenceType === 'months') return everyText({ count: intervalDays, unit: 'months' }, t);
	return intervalDays % 7 === 0
		? everyText({ count: intervalDays / 7, unit: 'weeks' }, t)
		: everyText({ count: intervalDays, unit: 'days' }, t);
}

/** What is due now, within a week and later. Own chores stand out by their ring, not by a group. */
export function groupChores(chores: Chore[]) {
	const sorted = [...chores].sort((a, b) => a.nextDueAt.localeCompare(b.nextDueAt));
	const within = (from: number, to: number) =>
		sorted.filter((chore) => {
			const days = calendarDayDistance(chore.nextDueAt, Date.now()) ?? 0;
			return days >= from && days <= to;
		});
	return [
		{ key: 'native.dueNow', chores: within(Number.NEGATIVE_INFINITY, 0) },
		{ key: 'native.choresThisWeek', chores: within(1, 7) },
		{ key: 'native.choresLater', chores: within(8, Number.POSITIVE_INFINITY) },
	].filter((group) => group.chores.length > 0) as {
		key: 'native.dueNow' | 'native.choresThisWeek' | 'native.choresLater';
		chores: Chore[];
	}[];
}
