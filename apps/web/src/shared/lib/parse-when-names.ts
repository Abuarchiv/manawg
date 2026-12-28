import { foldText, wordPattern } from '@/shared/i18n/lexicon/fold';
import type { Lexicon } from '@/shared/i18n/lexicon/types';
import { intlTag, type Locale } from '@/shared/i18n/locale';
import { allCurrencyWords } from './currency-words';

/** Folded word to value; the first entry of a word wins, so give the interface language first. */
export function vocabulary<T>(entries: Iterable<readonly [string, T]>): Map<string, T> {
	const words = new Map<string, T>();
	for (const [word, value] of entries) {
		const folded = foldText(word);
		if (folded && !words.has(folded)) words.set(folded, value);
	}
	return words;
}

export function alternation(words: readonly string[]): string {
	return words.length ? wordPattern(words.map((word) => foldText(word))) : '(?!)';
}

/** Month names as they stand alone and inside a date, long and short, without their dot. */
export function monthNames(locales: readonly Locale[]): Map<string, number> {
	return vocabulary(
		locales.flatMap((locale) =>
			(['long', 'short'] as const).flatMap((width) => {
				const options = { month: width, timeZone: 'UTC' } as const;
				const alone = new Intl.DateTimeFormat(intlTag(locale), options);
				const inDate = new Intl.DateTimeFormat(intlTag(locale), { ...options, day: 'numeric' });
				return Array.from({ length: 12 }, (_, month) => {
					const date = new Date(Date.UTC(2026, month, 15));
					const part = inDate.formatToParts(date).find((p) => p.type === 'month')?.value;
					return (
						[alone.format(date), part ?? '']
							// Portuguese abbreviates a month in a date to its number: "06".
							.filter((name) => !/\d/.test(name))
							.map((name) => [name.replace(/\.$/, ''), month + 1] as const)
					);
				}).flat();
			}),
		),
	);
}

/**
 * Weekdays, 0 = Sunday. The short names of `Intl` count only with a dot, as "so", "do" or "mar"
 * are words of their own; the lexicon lists those that are safe without one.
 */
export function weekdayNames(locales: readonly Locale[], lexicons: readonly Lexicon[]) {
	const fromIntl = locales.flatMap((locale) =>
		(['long', 'short'] as const).flatMap((width) => {
			const format = new Intl.DateTimeFormat(intlTag(locale), { weekday: width, timeZone: 'UTC' });
			// 4 January 2026 is a Sunday.
			return Array.from({ length: 7 }, (_, weekday) => {
				const name = format.format(new Date(Date.UTC(2026, 0, 4 + weekday)));
				return [width === 'short' ? `${name.replace(/\.$/, '')}.` : name, weekday] as const;
			});
		}),
	);
	const extra = lexicons.flatMap(({ dates }) =>
		dates.weekdayExtra.flatMap((words, weekday) => words.map((word) => [word, weekday] as const)),
	);
	return vocabulary([...fromIntl, ...extra]);
}

/**
 * What makes the number before it a count and not an hour: "10 Leute", "20 Euro". Measures and
 * containers of the `measured` lexicons; the interface language comes first in `lexicons`.
 */
export function countedPattern(
	lexicons: readonly Lexicon[],
	measured: readonly Lexicon[] = lexicons,
): string {
	return alternation([
		...lexicons.flatMap(({ dates }, index) =>
			dates.countedNouns.filter((word) => index === 0 || !dates.ownCountedNouns?.includes(word)),
		),
		...allCurrencyWords(lexicons),
		// Codes that are no word of a language, so that "um 10 CHF" names no hour.
		...['chf', 'usd', 'gbp', 'jpy', 'pln', 'sek', 'nok', 'dkk', 'czk', 'huf'],
		...measured.flatMap(({ shopping }) =>
			[...shopping.units, ...shopping.packaging].filter(
				(word) => !shopping.uncounted?.includes(word),
			),
		),
	]);
}

/** Regex source for the words right behind an hour: no word boundary before them, "19h". */
export function hourWordPattern(lexicons: readonly Lexicon[]): string {
	const words = lexicons.flatMap(({ dates }) => dates.hourWords).map((word) => foldText(word));
	return `(?:${words.join('|')})`;
}

type Span = [number, number];
/** A find in the folded text. */
export type Found<T> = { value: T; span: Span };

/** Blanked out, not removed, so that positions stay. */
export function blank(text: string, phrases: readonly string[]): string {
	return text.replace(new RegExp(alternation(phrases), 'gu'), (phrase) =>
		' '.repeat(phrase.length),
	);
}
