import type { Lexicon } from '@/shared/i18n/lexicon/types';
import type { Locale } from '@/shared/i18n/locale';
import {
	alternation,
	blank,
	countedPattern,
	type Found,
	hourWordPattern,
	vocabulary,
	weekdayNames,
} from './parse-when-names';

/** Bare hours below this ("um 3", "2h") are more likely a count or a duration. */
const FIRST_BARE_HOUR = 7;

/**
 * Whether the `at` word at a position is too weak to make a bare number an hour: "Wir sind alle 9"
 * is no Italian, "um 18" no German in a Portuguese flat.
 */
function doubtedAt(text: string, locales: readonly Locale[], lexicons: readonly Lexicon[]) {
	const own = lexicons[0]?.dates;
	const checks = lexicons.flatMap(({ dates }, index) => {
		const weak = index ? (dates.weakAt ?? []).filter((word) => !own?.weakAt?.includes(word)) : [];
		const ordinary = dates.at.filter((word) => own?.ordinaryAt?.includes(word));
		if (!weak.length && !ordinary.length) return [];
		const times = alternation([
			...dates.today,
			...dates.tomorrow,
			...dates.dayAfterTomorrow,
			...dates.pm,
			...dates.night,
			...[...weekdayNames(locales.slice(index, index + 1), [{ dates } as Lexicon]).keys()],
		]);
		// "Sabato sera alle 8", "alle 9 di stasera".
		const theirs = {
			before: new RegExp(`${times},? $`, 'u'),
			after: new RegExp(`^[\\p{L} ]+? \\d{1,2} ${times}`, 'u'),
		};
		return [
			{ words: weak, from: 13, theirs },
			{ words: ordinary, from: Number.POSITIVE_INFINITY, theirs },
		].filter(({ words }) => words.length);
	});
	return (index: number, hour: number) =>
		checks.some(
			({ words, from, theirs }) =>
				hour < from &&
				new RegExp(`^${alternation(words)} `, 'u').test(text.slice(index)) &&
				!theirs.before.test(text.slice(0, index)) &&
				!theirs.after.test(text.slice(index)),
		);
}

/** The first hour the folded text names, as "HH:MM"; `original` gives the text from a position on. */
export function timeOfDay(
	text: string,
	locales: readonly Locale[],
	lexicons: readonly Lexicon[],
	original: (index: number) => string,
): Found<string> | null {
	const hourWords = hourWordPattern(lexicons);
	const counted = lexicons.flatMap(({ dates }) => dates.countedHours);
	const at = alternation(lexicons.flatMap(({ dates }) => dates.at));
	// Another language's containers are ordinary words: "um 19 net", "a las 9 barra libre".
	const notAnHour = countedPattern(lexicons, lexicons.slice(0, 1));
	// Behind a number that is an hour: no other word, no further digits, nothing counted.
	// Named one by one: "¤" masks words and is a currency symbol too.
	const ends = (counted: string) =>
		`(?![\\p{L}\\p{N}%€$£¥₺₩₹]|[.,:/]\\d| ?(?:[%€$£¥₺₩₹]|${counted}))`;
	const hourEnds = ends(notAnHour);
	const hour = '(?<![\\d.,:/])(?<hour>\\d{1,2})';
	// "19-21 Uhr" and "19 bis 21 Uhr" start at 19. "und" needs "zwischen" right before the hour.
	// Abroad, a weak joiner needs a clock or an opening word: "8 alle 19 Uhr" names one hour.
	const ownUntil = lexicons[0]?.dates.weakUntil ?? [];
	const weakUntil = lexicons
		.flatMap(({ dates }) => dates.weakUntil ?? [])
		.filter((word) => !ownUntil.includes(word));
	const untilWords = lexicons.flatMap(({ dates }) => dates.until);
	const joiners = alternation(untilWords.filter((word) => !weakUntil.includes(word)));
	const weakJoiners = alternation(weakUntil);
	const rangeFrom = alternation(lexicons.flatMap(({ dates }) => dates.rangeFrom));
	const and = alternation(lexicons.flatMap(({ dates }) => dates.and));
	const between = alternation(lexicons.flatMap(({ dates }) => dates.between));
	const dayMarkers = alternation(lexicons.flatMap(({ dates }) => dates.dayMarkers ?? []));
	const joiner = `(?<!${dayMarkers} \\d{1,2})(?: ?[-–] ?| ${joiners} |(?<=${between} \\d{1,2}) ${and} |(?<=(?:${rangeFrom} \\d{1,2}|[:.h]\\d{2})) ${weakJoiners} )`;
	const until = `(?:${joiner}(?<until>\\d{1,2})(?:[:.]\\d{2})?)?`;
	// "19 Uhr 30" and "19 h 30", but not "2h 30" or "19 Uhr 30 Euro".
	const spoken = `(?:(?:(?<=\\p{L}{3})|(?<=\\d h)) (?<spoken>[0-5]\\d)(?![\\p{L}\\p{N}]|[.,:]\\d| ?(?:[%€$£¥₺₩₹]|${notAnHour})))?`;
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
	const before = alternation([...offsetsBefore.keys()]);
	const after = alternation([...offsetsAfter.keys()]);
	// As written: folded, French "à" is an "a".
	const introducers = lexicons.flatMap(({ dates }) => dates.hourIntroducers ?? []);
	const introducer = introducers.length
		? new RegExp(`(?<!\\p{L})(?:${introducers.join('|')}) *$`, 'iu')
		: null;
	const durations = lexicons.flatMap(({ dates }) => dates.durationAfter ?? []);
	const duration = new RegExp(`^ ?${alternation(durations)}`, 'u');
	const afterAt = new RegExp(`${at} $`, 'u');
	const dayPart = new RegExp(
		`(?<!\\p{L})${alternation(lexicons.flatMap(({ dates }) => dates.dayPartAt ?? []))} $`,
		'u',
	);
	const followers = alternation(lexicons.flatMap(({ dates }) => dates.dayPartFollowers ?? []));
	const countedThing = new RegExp(`^ (?!${followers})\\p{L}`, 'u');
	const unclearBehind = lexicons.flatMap(({ dates }) =>
		dates.unclearAfter ? [`${hour}(?:${dates.unclearAfter.source})`] : [],
	);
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
	const range = `${rangeFrom} ${hour} ${alternation(untilWords)} (?<until>\\d{1,2})${hourEnds}`;
	// 8 h moins le quart: the words behind an hour word need nothing in front.
	const spokenBehindWord = `${hour} ?(?:${hourWords}) (?<after>${after})`;
	// um 19, um 18.30; other dotted numbers are dates or prices. Behind an `at` word, its own
	// language says what is counted: "om 8 glas wegbrengen" under a German interface.
	const ownAtWords = lexicons[0]?.dates.at ?? [];
	const bareAt = lexicons.flatMap((lexicon, index) => {
		const words = lexicon.dates.at.filter((word) => !index || !ownAtWords.includes(word));
		if (!words.length) return [];
		const counted = countedPattern(lexicons, [lexicon]);
		return [`${alternation(words)} ${hour}(?:\\.(?<minute>00|15|30|45))?${ends(counted)}`];
	});
	const doubted = doubtedAt(text, locales, lexicons);
	const patterns = [
		spokenBefore,
		unclearHour,
		...unclearBehind,
		spokenBehindWord,
		spokenAfter,
		spokenMinutes,
		range,
		// 7pm, 7:30 p.m.
		`${hour}(?:[:.](?<minute>\\d{2}))?${until}(?<space> ?)(?<half>[ap])\\.?m(?![\\p{L}\\p{N}])`,
		// 19 Uhr, 19.30 Uhr, 19h
		`${hour}(?:[:.](?<minute>\\d{2}))?${until} ?(?<word>${hourWords})(?![\\p{L}\\p{N}])${spoken}`,
		// 19h30, 19u30
		`${hour}[hu](?<minute>\\d{2})(?![\\p{L}\\p{N}])`,
		// 19:30
		`${hour}:(?<minute>\\d{2})(?![\\d:])`,
		...bareAt,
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
				if (pattern === unclearHour || unclearBehind.includes(pattern)) {
					claimed.add(from);
					return [];
				}
				if (bareAt.includes(pattern) && doubted(match.index, Number(digits))) return [];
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
				const head = ungreeted.slice(0, match.index);
				const tail = ungreeted.slice(end);
				const night = !half && atNight(head, tail);
				// "akşam 8": the word that introduces the hour may also name the part of the day.
				const pm = inEvening(head, tail) || inEvening(ungreeted.slice(0, from), tail);
				// "8 uur lang" is a duration, unless a word such as "om" makes it a time.
				const lasting =
					word !== undefined &&
					!match.groups?.minute &&
					duration.test(text.slice(from + (digits?.length ?? 0))) &&
					!afterAt.test(text.slice(0, from));
				if (lasting) return [];
				const countsHours =
					word !== undefined && counted.includes(word) && !until && !match.groups?.minute;
				const written = original(0);
				const introduced =
					countsHours && introducer?.test(written.slice(0, -original(from).length));
				if (countsHours && !introduced && !spoken && !pm && !night) return [];
				// A spoken half or quarter says nothing about morning or evening, nor does "3'te".
				const bare =
					!match.groups?.minute &&
					!half &&
					(offset !== undefined || !word || word === 'h' || word.startsWith("'") || introduced);
				// "akşam 3 arkadaş" counts friends, "akşam 3 de" names the hour.
				const counting =
					bare &&
					offset === undefined &&
					!word &&
					hours < FIRST_BARE_HOUR &&
					dayPart.test(text.slice(0, from)) &&
					countedThing.test(text.slice(end));
				if (counting) return [];
				// "12 at night" is midnight and of either day, so it is no suggestion.
				if (!half && hours === 12 && (night || pm)) claimed.add(from);
				// "08:00" is already on the 24-hour clock.
				const evening =
					!half && hours < 12 && !digits?.startsWith('0') && (pm || (night && hours >= 6));
				// A small bare number is a time only next to such a word, and "2h" never is.
				const small = bare && hours < FIRST_BARE_HOUR && (word === 'h' || !(evening || night));
				if (pattern === range && !pm && !night) return [];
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
