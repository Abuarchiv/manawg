import { lexiconOrder, spelledAs } from '@/shared/i18n/lexicon';
import { foldText, wordPattern } from '@/shared/i18n/lexicon/fold';
import type { Lexicon } from '@/shared/i18n/lexicon/types';
import { intlTag, LOCALES, type Locale } from '@/shared/i18n/locale';
import {
	alternation,
	blank,
	countedPattern,
	type Found,
	hourWordPattern,
	monthNames,
	vocabulary,
	weekdayNames,
} from './parse-when-names';
import { timeOfDay } from './parse-when-time';

export interface When {
	/** `YYYY-MM-DD` */
	day: string;
	/** False if the text only names a time and `day` is today. */
	dayNamed: boolean;
	/** `HH:MM`, or null if the text names none. */
	time: string | null;
	/** Where the text names the day, or the time if it names no day. */
	range: [number, number];
}

/** Slashed numbers that are no date. */
const NOT_A_DATE = new Set(['1/2', '1/3', '1/4', '2/3', '3/4', '24/7']);

function isoDay(date: Date): string {
	const two = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/**
 * The folded text, and for each of its positions the position in the original. A word whose
 * accents tell it apart from the entries it folds to is masked.
 */
function fold(text: string, ui: Locale) {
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
	const masked = folded.replace(/\p{L}+/gu, (word, at: number) =>
		spelledAs(text.slice(origin[at], origin[at + word.length]), ui)
			? word
			: '¤'.repeat(word.length),
	);
	return { folded: masked, origin };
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
	// French "1er" only: German "3er" is three of a kind.
	const ordinal = `(?:${suffixes
		.map((suffix) => foldText(suffix).replace('.', '\\.'))
		.map((suffix) => (suffix === 'er' ? '(?<=(?<!\\d)1)er' : suffix))
		.join('|')})?`;
	// "mar. 19 h" is Tuesday at 19, not 19 March.
	const anHour = ` ?${hourWordPattern(lexicons)}(?![\\p{L}\\p{N}])`;
	// "Jan 2 Kisten", "Jan 5 Euro" count something.
	const aCount = ` ?(?:[%€$£¥₺₩₹]|${countedPattern(lexicons)})`;
	const year = '(?:,? ?(?<year>20\\d{2})(?![\\d:]))?';
	const capitalized = lexicons.flatMap(({ dates }) => dates.capitalizedMonths);
	const dayFirst = lexicons
		.flatMap(({ dates }) => dates.dayFirstMonths ?? [])
		.map((w) => foldText(w));
	// Months that only some interface languages read.
	const restricted = (field: 'ownMonths' | 'dayFirstAbroad') => {
		const own = lexicons[0]?.dates[field] ?? [];
		return new Set(
			lexicons.flatMap(({ dates }) => dates[field] ?? []).filter((word) => !own.includes(word)),
		);
	};
	const foreignMonths = restricted('ownMonths');
	const dayFirstAbroad = restricted('dayFirstAbroad');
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
			const name = groups.name ?? '';
			if (foreignMonths.has(name)) return [];
			if (dayFirstAbroad.has(name) && !/^\d/.test(match[0])) return [];
			// "may" is an English verb far more often than a month written in lowercase.
			const lowercaseCounts = /^\d/.test(match[0]) && dayFirst.includes(groups.name ?? '');
			if (groups.name && capitalized.includes(groups.name) && !lowercaseCounts) {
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

/** What must follow the short names that one lexicon restricts; null where anything may. */
function shortNameRules(lexicons: readonly Lexicon[]) {
	const allHourWords = lexicons.flatMap(({ dates }) => dates.hourWords);
	return lexicons.map(({ dates }, index) => {
		const at = alternation(dates.at);
		const hours = dates.hourWords.map((word) => foldText(word));
		const others = allHourWords
			.map((word) => foldText(word))
			.filter((word) => !hours.includes(word));
		// "Dom alle 8", not "Di 2 ore": no other language's words.
		const notOthers = others.length ? `(?! ?(?:${others.join('|')})(?!\\p{L}))` : '';
		const ownAt = new RegExp(`^,? ?(?:${at} )?\\d{1,2}(?!\\d)${notOthers}`, 'u');
		// Abroad "Sal 8pm" is English too, so am and pm do not mark the name's language.
		const ownAtAbroad = new RegExp(`${ownAt.source}(?!(?:[:.]\\d{2})? ?[ap]\\.?m(?!\\p{L}))`, 'u');
		// "Mo 19 Uhr" is German under any interface; "h" says nothing about the language.
		const marked = hours.filter((word) => word !== 'h');
		const abroad = new RegExp(
			`^,? ?(?:${at} \\d|\\d{1,2}(?:[:.]\\d{2})? ?(?:${marked.join('|') || '(?!)'})(?!\\p{L}))`,
			'u',
		);
		return (name: string): RegExp | null => {
			if (index > 0 && dates.weekdayShortOwnUi?.some((word) => foldText(word) === name)) {
				return abroad;
			}
			if (!dates.weekdayOwnAt?.some((word) => foldText(word) === name)) return null;
			return index > 0 ? ownAtAbroad : ownAt;
		};
	});
}

/**
 * A short weekday that counts only as written with a capital and followed by a time. Behind the
 * interface language's own names, its `at` word and a bare hour are enough: "Sa um 10".
 */
function shortWeekday(
	text: string,
	lexicons: readonly Lexicon[],
	original: (index: number) => string,
): Found<number> | null {
	const rules = shortNameRules(lexicons);
	const entries = lexicons.flatMap(({ dates }, index) =>
		dates.weekdayShort.flatMap((names, weekday) =>
			names.map((name) => ({
				name: foldText(name),
				weekday,
				own: index === 0,
				rule: rules[index],
			})),
		),
	);
	const at = alternation(lexicons.flatMap(({ dates }) => dates.at));
	const suffix = `(?:${hourWordPattern(lexicons)}|[ap]\\.?m)(?![\\p{L}\\p{N}])`;
	const time = `\\d{1,2}(?:[:h]\\d{2}| ?${suffix})`;
	const timed = new RegExp(`^,? ?(?:${at} )?${time}`, 'u');
	const ownAt = alternation(lexicons[0]?.dates.at ?? []);
	const bare = new RegExp(`^,? ?${ownAt} \\d{1,2}(?!\\d|[.,:/]\\d)`, 'u');
	const pattern = wordPattern(entries.map(({ name }) => name));
	for (const match of text.matchAll(new RegExp(pattern, 'gu'))) {
		const written = original(match.index)[0];
		if (written === written?.toLowerCase()) continue;
		const rest = text.slice(match.index + match[0].length);
		const entry = entries.find(
			({ name, own, rule }) =>
				name === match[0] &&
				(timed.test(rest) || (own && bare.test(rest))) &&
				(rule?.(name)?.test(rest) ?? true),
		);
		if (entry) {
			return { value: entry.weekday, span: [match.index, match.index + match[0].length] };
		}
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
	const further = lexicons.flatMap(({ dates }) => dates.inDays ?? []);
	// "in 3 Tagen", "dentro de 3 días", up to a week ahead.
	const fromIntl = locales.flatMap((locale) => {
		const format = new Intl.RelativeTimeFormat(intlTag(locale), { numeric: 'auto' });
		const counted = new Intl.RelativeTimeFormat(intlTag(locale), { numeric: 'always' });
		return Array.from({ length: 8 }, (_, offset) => offset).flatMap((offset) =>
			[format, counted].map((words) => [words.format(offset, 'day'), offset] as const),
		);
	});
	const relative = vocabulary([...fromLexicons, ...further, ...fromIntl]);
	const rest = blank(
		text,
		lexicons.flatMap(({ dates }) => dates.notTomorrow),
	);
	const word = findWord(rest, relative);
	return word && { value: inDays(word.value), span: word.span };
}

/**
 * The day and time a text names, in any language we offer; null if it names neither. A date
 * comes before a weekday, a weekday before "tomorrow". A time without a day means today.
 */
export function parseWhen(text: string, now: Date, ui: Locale): When | null {
	const { folded, origin } = fold(text, ui);
	const locales = [ui, ...LOCALES.filter((locale) => locale !== ui)];
	const lexicons = lexiconOrder(ui);
	const months = new Map([
		...monthNames(locales),
		...vocabulary(lexicons.flatMap(({ dates }) => dates.monthExtra ?? [])),
	]);
	const position = (index: number) => origin[index] ?? text.length;

	const day =
		explicitDate(folded, now, months, lexicons, (index) => text.slice(position(index))) ??
		namedDay(folded, now, locales, lexicons, (index) => text.slice(position(index)));
	const time = timeOfDay(folded, locales, lexicons, (index) => text.slice(position(index)));
	const span = (day ?? time)?.span;
	if (!span) return null;
	return {
		day: isoDay(day?.value ?? now),
		dayNamed: day !== null,
		time: time?.value ?? null,
		range: [position(span[0]), position(span[1])],
	};
}
