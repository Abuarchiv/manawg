import 'server-only';
import { wallMinutes } from '../utils/flat-day';
import { db } from './index';
import { wgs } from './schema';

/** The time zones that flats live in; crons work through them one by one. */
export async function flatTimeZones(): Promise<string[]> {
	const rows = await db.selectDistinct({ timeZone: wgs.timeZone }).from(wgs);
	return rows.map((row) => row.timeZone);
}

/**
 * Whether reminders may go out in the zone now. Each reminder cron starts every eight hours, so
 * these eight hours of the day meet every zone exactly once a day, and never at night.
 */
export function isReminderTime(zone: string, now: Date): boolean {
	const hour = Math.floor(wallMinutes(now, zone) / 60);
	return hour >= 8 && hour < 16;
}
