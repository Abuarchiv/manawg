/** The day a week begins with, counted as `Date.getDay()` does: Sunday, Monday or Saturday. */
export type WeekStart = 0 | 1 | 6;

const MONDAY: WeekStart = 1;

// From the week data of Unicode (CLDR), by the country that pays with the currency.
const SUNDAY =
	'BDT BRL BSD BTN BWP BZD CAD COP DOP ETB GTQ HKD HNL IDR ILS INR ISK JMD JPY KES KHR KRW LAK MMK MOP MXN MZN NIO NPR PAB PEN PHP PKR PYG SAR SGD THB TTD TWD USD VES WST XCD YER ZAR ZWG';
const SATURDAY = 'AFN BHD DJF DZD EGP IQD IRR JOD KWD LYD OMR QAR SDG SYP';

/**
 * The day the week of a flat begins with. The currency tells the country: a language does not, since
 * many outside the United States run their phone in American English. In Europe it is always Monday,
 * also for a flat there that keeps its books in dollars.
 */
export function weekStartOf(flat: { currency: string; timeZone: string }): WeekStart {
	if (flat.timeZone.startsWith('Europe/')) return MONDAY;
	if (SUNDAY.includes(flat.currency)) return 0;
	return SATURDAY.includes(flat.currency) ? 6 : MONDAY;
}

/** How many days of the week have passed before this one; `weekday` as from `Date.getDay()`. */
export const daysIntoWeek = (weekday: number, weekStart: WeekStart = MONDAY): number =>
	(weekday - weekStart + 7) % 7;
