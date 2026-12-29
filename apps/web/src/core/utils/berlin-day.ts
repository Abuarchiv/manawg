/** The helpers of `flat-day` for Europe/Berlin, for the tests. */
import { DEFAULT_TIME_ZONE } from '../validators/time-zone';
import * as day from './flat-day';

export const berlinDayKey = (date: Date) => day.dayKeyOf(date, DEFAULT_TIME_ZONE);
export const startOfBerlinDay = (date: Date) => day.startOfDay(date, DEFAULT_TIME_ZONE);
export const nextBerlinDayStart = (start: Date) => day.nextDayStart(start, DEFAULT_TIME_ZONE);
export const instantAtBerlinWallTime = (dayKey: string, minutes: number) =>
	day.instantAtWallTime(dayKey, minutes, DEFAULT_TIME_ZONE);
