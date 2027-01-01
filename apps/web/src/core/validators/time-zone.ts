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

/** Zones that were renamed. Every engine knows the old name, older devices only that one. */
const RENAMED: Record<string, string> = {
	'Africa/Asmera': 'Africa/Asmara',
	'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
	'America/Catamarca': 'America/Argentina/Catamarca',
	'America/Coral_Harbour': 'America/Atikokan',
	'America/Cordoba': 'America/Argentina/Cordoba',
	'America/Godthab': 'America/Nuuk',
	'America/Indianapolis': 'America/Indiana/Indianapolis',
	'America/Jujuy': 'America/Argentina/Jujuy',
	'America/Louisville': 'America/Kentucky/Louisville',
	'America/Mendoza': 'America/Argentina/Mendoza',
	'Asia/Calcutta': 'Asia/Kolkata',
	'Asia/Katmandu': 'Asia/Kathmandu',
	'Asia/Rangoon': 'Asia/Yangon',
	'Asia/Saigon': 'Asia/Ho_Chi_Minh',
	'Atlantic/Faeroe': 'Atlantic/Faroe',
	'Europe/Kiev': 'Europe/Kyiv',
	'Pacific/Enderbury': 'Pacific/Kanton',
	'Pacific/Ponape': 'Pacific/Pohnpei',
	'Pacific/Truk': 'Pacific/Chuuk',
};

/** One name for each zone, whichever a device reports: the one that is stored and compared. */
export const storedTimeZone = (zone: string) =>
	Object.keys(RENAMED).find((old) => RENAMED[old] === zone) ?? zone;

/** "America/New York" for people, by today's name. */
export const timeZoneLabel = (zone: string) => (RENAMED[zone] ?? zone).replaceAll('_', ' ');
