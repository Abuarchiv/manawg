import { dayKeyOf, instantAtWallTimeOrAfterGap, toDayKey } from '@/core/utils/flat-day';
import { MS_PER_DAY } from '@/core/utils/time';
import type { Chore } from '@/features/chores/components/chore-types';

type LastRound = Pick<Chore, 'lastCompletedAt'>;

/**
 * The days a chore can be entered for. The server goes back a week at most, and one round is not
 * done before the last.
 */
export function doneDays({ lastCompletedAt }: LastRound, zone: string) {
	const today = dayKeyOf(new Date(), zone);
	const daysAgo = (days: number) =>
		new Date(Date.parse(`${today}T12:00:00Z`) - days * MS_PER_DAY).toISOString().slice(0, 10);
	const [, first = today] = [daysAgo(6), toDayKey(lastCompletedAt ?? '', zone)].sort();
	return { first, yesterday: daysAgo(1), today };
}

/** Noon of `day` in the zone of the flat, but never before the round before. */
export function doneAtOn(day: string, { lastCompletedAt }: LastRound, zone: string): number {
	const last = Date.parse(lastCompletedAt ?? '') || 0;
	return Math.max(instantAtWallTimeOrAfterGap(day, 12 * 60, zone)?.getTime() ?? 0, last + 1);
}
