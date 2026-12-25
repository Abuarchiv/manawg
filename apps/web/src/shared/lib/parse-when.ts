import { lexiconOrder } from '@/shared/i18n/lexicon';
import { foldText, wordPattern } from '@/shared/i18n/lexicon/fold';
import type { Lexicon } from '@/shared/i18n/lexicon/types';
import { intlTag, LOCALES, type Locale } from '@/shared/i18n/locale';
import {
	alternation,
	countedPattern,
	hourWordPattern,
	monthNames,
	vocabulary,
	weekdayNames,
} from './parse-when-names';

export interface When {
	/** `YYYY-MM-DD` */
	day: string;
	/** `HH:MM`, or null if the text names none. */
	time: string | null;
	/** Where the text names the day, or the time if it names no day. */
	range: [number, number];
}

type Span = [number, number];
/** A find in the folded text. */
type Found<T> = { value: T; span: Span };

/** Bare hours below this ("um 3", "2h") are more likely a count or a duration. */
const FIRST_BARE_HOUR = 7;
/** Slashed numbers that are no date. */
const NOT_A_DATE = new Set(['1/2', '1/3', '1/4', '2/3', '3/4', '24/7']);

function isoDay(date: Date): string {
	const two = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** The folded text, and for each of its positions the position in the original. */
function fold(text: string) {
	let folded = '';
	const origin: number[] = [];
	let index = 0;
	for (const character of text) {
		const part = foldText(character === '’' ? "'" : character);
		for (let i = 0; i < part.length; i++) origin.push(index);
		folded += part;
		index += character.length;
	}
	origin.push(index);
	return { folded, origin };
}

/**
 * The first of the words in the text; the longest one where several start at the same place. A
 * word with a dot counts only where `dot.before` follows it and, unless it opens the text or is in
 * `dot.lowercase`, as written with a capital: "so.", "do." or "mar." also end a sentence.
 */
function findWord<T>(
	text: string,
	words: Map<string, T>,
	dot?: { before: string; lowercase: Set<string>; original: (index: number) => string },
): Found<T> | null {
	if (words.size === 0) return null;
	const keys = [...words.keys()];
	const dotted = dot ? keys.filter((word) => word.endsWith('.')) : [];
	const plain = keys.filter((word) => !dotted.includes(word));
	const pattern = [
		plain.length ? wordPattern(plain) : '(?!)',
		dot && dotted.length ? `${wordPattern(dotted)}(?=${dot.before})` : '(?!)',
	].join('|');
	for (const match of text.matchAll(new RegExp(pattern, 'gu'))) {
		if (dot && match.index > 0 && match[0].endsWith('.') && !dot.lowercase.has(match[0])) {
			const written = dot.original(match.index)[0];
			if (written === written?.toLowerCase()) continue;
		}
		return {
			value: words.get(match[0]) as T,
			span: [match.index, match.index + match[0].length],
		};
	}
	return null;
}

/** The day, in the year given or else the next time it comes; null for a day that never is. */
function calendarDay(now: Date, day: number, month: number, year?: number): Date | null {
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	for (const candidate of year ? [year] : [now.getFullYear(), now.getFullYear() + 1]) {
		const date = new Date(candidate, month - 1, day);
		const exists = date.getMonth() === month - 1 && date.getDate() === day;
		if (exists && (year || date >= today)) return date;
	}
	return null;
}

function explicitDate(
	text: string,
	now: Date,
	months: Map<string, number>,
	lexicons: readonly Lexicon[],
	original: (index: number) => string,
): Found<Date> | null {
	const name = `(?:${alternation([...months.keys()])})`;
	const of = alternation(lexicons.flatMap(({ dates }) => dates.of));
	const measure = alternation(
		lexicons.flatMap(({ shopping }) => [...shopping.units, ...shopping.packaging]),
	);
	const suffixes = lexicons.flatMap(({ dates }) => dates.ordinals);
	const ordinal = `(?:${suffixes.map((suffix) => foldText(suffix).replace('.', '\\.')).join('|')})?`;
	// "mar. 19 h" is Tuesday at 19, not 19 March.
	const anHour = ` ?${hourWordPattern(lexicons)}(?![\\p{L}\\p{N}])`;
	// "Jan 2 Kisten", "Jan 5 Euro" count something.
	const aCount = ` ?(?:[%€$]|${countedPattern(lexicons)})`;
	const year = '(?:,? ?(?<year>20\\d{2})(?![\\d:]))?';
	const capitalized = lexicons.flatMap(({ dates }) => dates.capitalizedMonths);
	const patterns = [
		// 3.1. and 3.1.2027
		'(?<![\\d.,])(?<day>\\d{1,2})\\.(?<month>\\d{1,2})\\.(?<year>\\d{4}|\\d{2})?(?!\\d)',
		// 3/1 and 3/1/2027, unless an amount: "1/8 l"
		`(?<![\\d/.,])(?<day>\\d{1,2})/(?<month>\\d{1,2})(?:/(?<year>\\d{4}|\\d{2}))?(?![\\d/])(?! ?${measure})`,
		// 5. Januar, 3 January, 5 de enero
		`(?<![\\d.,:])(?<day>\\d{1,2})${ordinal} ?(?:${of} )?(?<name>${name})${year}`,
		// January 3rd
		`(?<name>${name})\\.? (?<day>\\d{1,2})${ordinal}(?![\\p{L}\\p{N}]|[.:]\\d|${anHour}|${aCount})${year}`,
	];
	const found = patterns.flatMap((pattern) =>
		[...text.matchAll(new RegExp(pattern, 'gu'))].flatMap((match): Found<Date>[] => {
			const groups = match.groups ?? {};
			if (NOT_A_DATE.has(match[0])) return [];
			// "may" is an English verb far more often than a month written in lowercase.
			if (groups.name && capitalized.includes(groups.name)) {
				const written = original(match.index + match[0].indexOf(groups.name))[0];
				if (written === written?.toLowerCase()) return [];
			}
			const written = groups.year ? Number(groups.year) : undefined;
			const date = calendarDay(
				now,
				Number(groups.day),
				groups.name ? (months.get(groups.name) ?? 0) : Number(groups.month),
				written !== undefined && written < 100 ? 2000 + written : written,
			);
			return date ? [{ value: date, span: [match.index, match.index + match[0].length] }] : [];
		}),
	);
	return found.sort((a, b) => a.span[0] - b.span[0])[0] ?? null;
}

/** A short weekday that counts only as written with a capital and followed by a time. */
function shortWeekday(
	text: string,
	lexicons: readonly Lexicon[],
	original: (index: number) => string,
): Found<number> | null {
	const words = vocabulary(
		lexicons.flatMap(({ dates }) =>
			dates.weekdayShort.flatMap((names, weekday) => names.map((name) => [name, weekday] as const)),
		),
	);
	const at = alternation(lexicons.flatMap(({ dates }) => dates.at));
	const suffix = `(?:${hourWordPattern(lexicons)}|[ap]\\.?m)(?![\\p{L}\\p{N}])`;
	const time = `\\d{1,2}(?:[:h]\\d{2}| ?${suffix})`;
	const pattern = `${wordPattern([...words.keys()])}(?=,? ?(?:${at} )?${time})`;
	for (const match of text.matchAll(new RegExp(pattern, 'gu'))) {
		const written = original(match.index)[0];
		if (written === written?.toLowerCase()) continue;
		const value = words.get(match[0]) as number;
		return { value, span: [match.index, match.index + match[0].length] };
	}
	return null;
}

function namedDay(
	text: string,
	now: Date,
	locales: readonly Locale[],
	lexicons: readonly Lexicon[],
	original: (index: number) => string,
): Found<Date> | null {
	const inDays = (offset: number) =>
		new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);

	const weekdays = [...weekdayNames(locales, lexicons)];
	// A written out name beats an abbreviation: "I think so. See you Thursday".
	const short = ([word]: [string, number]) => word.length <= 3 || word.endsWith('.');
	// A dot needs a number to follow: "Fr. 19 Uhr".
	const at = alternation(lexicons.flatMap(({ dates }) => dates.at));
	const weekday =
		findWord(text, new Map(weekdays.filter((entry) => !short(entry)))) ??
		findWord(text, new Map(weekdays.filter(short)), {
			before: `,? ?(?:${at} )?\\d`,
			lowercase: new Set(
				lexicons.flatMap(({ dates }) => dates.weekdayLowercase.map((word) => foldText(word))),
			),
			original,
		}) ??
		shortWeekday(text, lexicons, original);
	// The weekday of today means the one next week.
	if (weekday) {
		return { value: inDays((weekday.value - now.getDay() + 7) % 7 || 7), span: weekday.span };
	}

	const fromLexicons = lexicons.flatMap(({ dates }) =>
		[dates.today, dates.tomorrow, dates.dayAfterTomorrow].flatMap((words, offset) =>
			words.map((word) => [word, offset] as const),
		),
	);
	// "in 3 Tagen", "dentro de 3 días", up to a week ahead.
	const fromIntl = locales.flatMap((locale) => {
		const format = new Intl.RelativeTimeFormat(intlTag(locale), { numeric: 'auto' });
		const counted = new Intl.RelativeTimeFormat(intlTag(locale), { numeric: 'always' });
		return Array.from({ length: 8 }, (_, offset) => offset).flatMap((offset) =>
			[format, counted].map((words) => [words.format(offset, 'day'), offset] as const),
		);
	});
	const relative = vocabulary([...fromLexicons, ...fromIntl]);
	const rest = blank(
		text,
		lexicons.flatMap(({ dates }) => dates.notTomorrow),
	);
	const word = findWord(rest, relative);
	return word && { value: inDays(word.value), span: word.span };
}

/** Blanked out, not removed, so that positions stay. */
function blank(text: string, phrases: readonly string[]): string {
	return text.replace(new RegExp(alternation(phrases), 'gu'), (phrase) =>
		' '.repeat(phrase.length),
	);
}

function timeOfDay(
	text: string,
	locales: readonly Locale[],
	lexicons: readonly Lexicon[],
	original: (index: number) => string,
): Found<string> | null {
	const hourWords = hourWordPattern(lexicons);
	const counted = lexicons.flatMap(({ dates }) => dates.countedHours);
	const at = alternation(lexicons.flatMap(({ dates }) => dates.at));
	const notAnHour = countedPattern(lexicons);
	// Behind a number that is an hour: no other word, no further digits, nothing counted.
	const hourEnds = `(?![\\p{L}\\p{N}%€$]|[.,:/]\\d| ?(?:[%€$]|${notAnHour}))`;
	const hour = '(?<![\\d.,:/])(?<hour>\\d{1,2})';
	// "19-21 Uhr" and "19 bis 21 Uhr" start at 19. "und" needs "zwischen" right before the hour.
	const joiners = alternation(lexicons.flatMap(({ dates }) => dates.until));
	const and = alternation(lexicons.flatMap(({ dates }) => dates.and));
	const between = alternation(lexicons.flatMap(({ dates }) => dates.between));
	const joiner = `(?: ?[-–] ?| ${joiners} |(?<=${between} \\d{1,2}) ${and} )`;
	const until = `(?:${joiner}(?<until>\\d{1,2})(?:[:.]\\d{2})?)?`;
	// "19 Uhr 30", but not "2h 30" or "19 Uhr 30 Euro".
	const spoken = `(?:(?<=\\p{L}{3}) (?<spoken>[0-5]\\d)(?![\\p{L}\\p{N}]|[.,:]\\d| ?(?:[%€$]|${notAnHour})))?`;
	// "abend um 8", "Samstagabend Kino um 8", "7 tonight": the words stand right by the hour.
	// Behind it, only a day may stand in between: "6:30 tomorrow evening".
	const days = alternation([
		...lexicons.flatMap(({ dates }) => [
			...dates.today,
			...dates.tomorrow,
			...dates.dayAfterTomorrow,
		]),
		...[...weekdayNames(locales, lexicons).keys()].filter((word) => !word.endsWith('.')),
	]);
	// Before the hour, no day may stand in between: "heute Abend Kino, morgen um 8".
	const around = (words: readonly string[]) => {
		const any = alternation(words);
		const before = new RegExp(`${any}(?:,? (?!${days})[\\p{L}-]+){0,2},? ?$`, 'u');
		const after = new RegExp(`^ ?(?:${days} )?${any}`, 'u');
		return (head: string, tail: string) => before.test(head) || after.test(tail);
	};
	const inEvening = around(lexicons.flatMap(({ dates }) => dates.pm));
	const atNight = around(lexicons.flatMap(({ dates }) => dates.night));
	const ungreeted = blank(
		text,
		lexicons.flatMap(({ dates }) => dates.notPm),
	);
	const offsetsBefore = vocabulary(lexicons.flatMap(({ dates }) => dates.minutesBefore));
	const offsetsAfter = vocabulary(lexicons.flatMap(({ dates }) => dates.minutesAfter));
	const minuteJoiner = alternation(lexicons.flatMap(({ dates }) => dates.minuteJoiner));
	// The interface language reads its own words: "half 8" is 7:30 in Dutch.
	const own = new Set(lexicons[0]?.dates.minutesBefore.map(([word]) => word));
	const unclear = alternation(
		lexicons.flatMap(({ dates }) => dates.unclearClock).filter((word) => !own.has(word)),
	);
	const rangeFrom = alternation(lexicons.flatMap(({ dates }) => dates.rangeFrom));
	const before = alternation([...offsetsBefore.keys()]);
	const after = alternation([...offsetsAfter.keys()]);
	const suffix = `(?:(?<space> ?)(?<half>[ap])\\.?m| ?(?<word>${hourWords}))?`;
	// halb 8, quarter to 8pm
	const spokenBefore = `(?<before>${before}) ${hour}${until}${suffix}${hourEnds}`;
	// viertel 8: no telling which time, so nothing else may read these digits. "im Viertel 20:00"
	// names a clear one.
	const unclearHour = `${unclear} (?<hour>1[0-2]|0?[1-9])(?![\\p{N}]|[:.]\\d)`;
	// a las 8 y media
	const spokenAfter = `${at} ${hour} (?<after>${after})`;
	// a las 10 y 30
	const spokenMinutes = `${at} ${hour} ${minuteJoiner} (?<spoken>[0-5]\\d)${hourEnds}`;
	// from 6 to 8 in the evening
	const range = `${rangeFrom} ${hour} ${joiners} (?<until>\\d{1,2})${hourEnds}`;
	const patterns = [
		spokenBefore,
		unclearHour,
		spokenAfter,
		spokenMinutes,
		range,
		// 7pm, 7:30 p.m.
		`${hour}(?:[:.](?<minute>\\d{2}))?${until}(?<space> ?)(?<half>[ap])\\.?m(?![\\p{L}\\p{N}])`,
		// 19 Uhr, 19.30 Uhr, 19h
		`${hour}(?:[:.](?<minute>\\d{2}))?${until} ?(?<word>${hourWords})(?![\\p{L}\\p{N}])${spoken}`,
		// 19h30
		`${hour}h(?<minute>\\d{2})(?![\\p{L}\\p{N}])`,
		// 19:30
		`${hour}:(?<minute>\\d{2})(?![\\d:])`,
		// um 19, um 18.30; other dotted numbers are dates or prices
		`${at} ${hour}(?:\\.(?<minute>00|15|30|45))?${hourEnds}`,
	];
	/** Digits that one reading knows to give no time, so no other may take them. */
	const claimed = new Set<number>();
	const found = patterns.flatMap((pattern, rank) =>
		[...text.matchAll(new RegExp(pattern, 'gu'))].flatMap(
			(match): (Found<string> & { rank: number; from: number })[] => {
				const { hour: digits, half, space, word, until, spoken } = match.groups ?? {};
				const { before, after } = match.groups ?? {};
				const offset = offsetsBefore.get(before ?? '') ?? offsetsAfter.get(after ?? '');
				const from = match.index + match[0].indexOf(digits ?? '');
				if (pattern === unclearHour) {
					claimed.add(from);
					return [];
				}
				const minute = match.groups?.minute ?? spoken ?? '00';
				const end = match.index + match[0].length;
				let hours = Number(digits);
				if (half) {
					// "um 8 am Bahnhof": there "am" is German and a noun follows.
					if (space && half === 'a' && /^ \p{Lu}/u.test(original(end))) return [];
					if (hours < 1 || hours > 12) return [];
					hours %= 12;
					// "11-1pm" starts in the other half of the day.
					const crosses = until !== undefined && hours > Number(until) % 12;
					if ((half === 'p') !== crosses) hours += 12;
				}
				// A spoken half or quarter says nothing about morning or evening.
				const bare =
					!match.groups?.minute && !half && (offset !== undefined || !word || word === 'h');
				if (word && counted.includes(word) && !until && !match.groups?.minute) return [];
				const head = ungreeted.slice(0, match.index);
				const tail = ungreeted.slice(end);
				const night = !half && atNight(head, tail);
				// "12 at night" is midnight and of either day, so it is no suggestion.
				if (!half && hours === 12 && (night || inEvening(head, tail))) claimed.add(from);
				// "08:00" is already on the 24-hour clock.
				const evening =
					!half &&
					hours < 12 &&
					!digits?.startsWith('0') &&
					(inEvening(head, tail) || (night && hours >= 6));
				// A small bare number is a time only next to such a word, and "2h" never is.
				const small = bare && hours < FIRST_BARE_HOUR && (word === 'h' || !(evening || night));
				if (pattern === range && !inEvening(head, tail) && !night) return [];
				// "quarter to 1 tonight" is shortly before 1 at night, not before 13:00.
				const beforeOne = evening && hours === 1 && (offset ?? 0) < 0;
				if (hours > 23 || Number(minute) > 59 || small || beforeOne) {
					// "viertel nach 3 Uhr" must not be read again as 3 o'clock.
					if (offset !== undefined) claimed.add(from);
					return [];
				}
				if (evening) hours += 12;
				const total = (hours * 60 + Number(minute) + (offset ?? 0) + 1440) % 1440;
				const two = (part: number) => String(part).padStart(2, '0');
				const value = `${two(Math.floor(total / 60))}:${two(total % 60)}`;
				return [{ value, span: [match.index, end], rank, from }];
			},
		),
	);
	// The earliest hour; of two readings of the same digits, the one of the earlier pattern.
	found.sort((a, b) => a.from - b.from || a.rank - b.rank);
	return found.find(({ from }) => !claimed.has(from)) ?? null;
}

/**
 * The day and time a text names, in any language we offer; null if it names neither. A date
 * comes before a weekday, a weekday before "tomorrow". A time without a day means today.
 */
export function parseWhen(text: string, now: Date, ui: Locale): When | null {
	const { folded, origin } = fold(text);
	const locales = [ui, ...LOCALES.filter((locale) => locale !== ui)];
	const lexicons = lexiconOrder(ui);
	const position = (index: number) => origin[index] ?? text.length;

	const day =
		explicitDate(folded, now, monthNames(locales), lexicons, (index) =>
			text.slice(position(index)),
		) ?? namedDay(folded, now, locales, lexicons, (index) => text.slice(position(index)));
	const time = timeOfDay(folded, locales, lexicons, (index) => text.slice(position(index)));
	const span = (day ?? time)?.span;
	if (!span) return null;
	return {
		day: isoDay(day?.value ?? now),
		time: time?.value ?? null,
		range: [position(span[0]), position(span[1])],
	};
}
