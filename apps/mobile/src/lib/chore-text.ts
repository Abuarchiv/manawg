import { dueLabel } from '@/composition/dashboard-today';
import { formatShortDate } from '@/core/utils/time';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { formatChoreCadence } from '@/features/chores/components/chore-cadence';
import type { Chore } from '@/features/chores/components/chore-types';
import { locale, type useT } from '~/lib/i18n';

type Translate = ReturnType<typeof useT>;

/** Up to a week ahead people count days, after that they look for the date. */
export function choreDueText(nextDueAt: string, t: Translate): string {
	const days = calendarDayDistance(nextDueAt, Date.now());
	if (days !== null && days > 7) return formatShortDate(nextDueAt, 'Europe/Berlin', locale);
	return t(dueLabel(nextDueAt, Date.now()));
}

export function cadenceText(
	{ intervalDays, recurrenceType }: Pick<Chore, 'intervalDays' | 'recurrenceType'>,
	t: Translate,
): string {
	if (recurrenceType === 'days' && intervalDays > 1 && intervalDays !== 7) {
		return intervalDays % 7 === 0
			? t('native.everyWeeks', { count: intervalDays / 7 })
			: t('native.everyDays', { count: intervalDays });
	}
	return t(formatChoreCadence(intervalDays, recurrenceType));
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
		{ key: 'chores.groups.week', chores: within(1, 7) },
		{ key: 'chores.groups.later', chores: within(8, Number.POSITIVE_INFINITY) },
	].filter((group) => group.chores.length > 0) as {
		key: 'native.dueNow' | 'chores.groups.week' | 'chores.groups.later';
		chores: Chore[];
	}[];
}
