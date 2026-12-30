/** The zone of flats without one of their own: all that were created before there was a choice. */
export const DEFAULT_TIME_ZONE = 'Europe/Berlin';

/** Whether this runtime can calculate in the IANA zone; offsets such as "+02:00" do not count. */
export function isTimeZone(value: unknown): value is string {
	if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_+/-]{1,63}$/.test(value)) return false;
	try {
		new Intl.DateTimeFormat('en-CA', { timeZone: value });
		return true;
	} catch {
		return false;
	}
}

/** "America/New York" for people. */
export const timeZoneLabel = (zone: string) => zone.replaceAll('_', ' ');
