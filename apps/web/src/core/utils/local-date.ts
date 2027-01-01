import { dayKeyOf, endOfDay, instantAtWallTime, instantOfDay, startOfDay } from './flat-day';

/**
 * A picked `<input type="date">` value as an instant that is that calendar day
 * on the device, in the flat's zone and in UTC. Local noon does it wherever
 * the three are close; else the midpoint of the three days' overlap is used,
 * and where there is none (a flat on the other side of the world) the flat wins.
 */
export function inputDateToIso(value: string, zone: string): string | null {
	if (value.trim().length === 0) return null;
	const parts = value.split('-').map((part) => Number.parseInt(part, 10));
	const year = parts[0];
	const month = parts[1];
	const day = parts[2];
	if (year === undefined || month === undefined || day === undefined) return null;
	const noon = new Date(year, month - 1, day, 12, 0, 0);
	if (dayKeyOf(noon, zone) === value && noon.toISOString().startsWith(value))
		return noon.toISOString();
	const flatNoon = /^\d{4}-\d{2}-\d{2}$/.test(value) ? instantAtWallTime(value, 720, zone) : null;
	if (!flatNoon) return noon.toISOString();
	const start = Math.max(
		new Date(year, month - 1, day).getTime(),
		startOfDay(flatNoon, zone).getTime(),
		Date.UTC(year, month - 1, day),
	);
	const end = Math.min(
		new Date(year, month - 1, day + 1).getTime(),
		endOfDay(flatNoon, zone).getTime() + 1,
		Date.UTC(year, month - 1, day + 1),
	);
	if (start >= end) return (instantOfDay(value, zone) ?? flatNoon).toISOString();
	return new Date((start + end) / 2).toISOString();
}

/** Today's date in the browser's time zone, as an `<input type="date">` value. */
export function todayInputValue(now = new Date()): string {
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, '0');
	const day = String(now.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

/** A timestamp as the `<input type="date">` value of its local calendar day. */
export function isoToInputDate(iso: string): string {
	const date = new Date(iso);
	return Number.isNaN(date.getTime()) ? todayInputValue() : todayInputValue(date);
}

/** An untouched date input (null) is the current day, also in a tab left open past midnight. */
export function inputDateOrToday(picked: string | null, now = new Date()): string {
	return picked ?? todayInputValue(now);
}

/** Milliseconds until just after the next local midnight, so a timer fires on the new day. */
export function msUntilNextLocalDay(now = new Date()): number {
	const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
	return next.getTime() - now.getTime();
}

/**
 * Today as a picked `<input type="date">` value is stored (see `inputDateToIso`), so a
 * start date is the same calendar day on the device, in the flat's zone and in UTC.
 */
export function todayAsPickedDate(zone: string, now = new Date()): Date {
	return new Date(inputDateToIso(todayInputValue(now), zone) ?? now);
}
