import { berlinDayKey, toBerlinDayKey } from '@/core/utils/berlin-day';
import { MS_PER_DAY } from '@/core/utils/time';
import type { Chore } from '@/features/chores/components/chore-types';

type LastRound = Pick<Chore, 'lastCompletedAt'>;

/**
 * The days a chore can be entered for. The server goes back a week at most, and one round is not
 * done before the last.
 */
export function doneDays({ lastCompletedAt }: LastRound) {
	const today = berlinDayKey(new Date());
	const daysAgo = (days: number) =>
		new Date(Date.parse(`${today}T12:00:00Z`) - days * MS_PER_DAY).toISOString().slice(0, 10);
	const [, first = today] = [daysAgo(6), toBerlinDayKey(lastCompletedAt ?? '')].sort();
	return { first, yesterday: daysAgo(1), today };
}

/** Noon of `day`, which is that day in every time zone, but never before the round before. */
export function doneAtOn(day: string, { lastCompletedAt }: LastRound): number {
	const last = Date.parse(lastCompletedAt ?? '') || 0;
	return Math.max(Date.parse(`${day}T12:00:00Z`), last + 1);
}
