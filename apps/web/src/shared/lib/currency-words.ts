import type { Lexicon } from '@/shared/i18n/lexicon/types';

/** The currency words of the lexicons, whatever currency they name. */
export function allCurrencyWords(lexicons: readonly Lexicon[]): string[] {
	return lexicons.flatMap(({ money }) => Object.values(money.currencyWords).flat());
}

/** Regex source for any of the marks, longest first; "i" also stands for Turkish "İ" and "ı". */
export function markPattern(marks: readonly string[]): string {
	const escaped = [...marks]
		.sort((a, b) => b.length - a.length)
		.map((mark) => mark.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&').replace(/[iı]/g, '[iıİ]'));
	return `(?:${escaped.join('|') || '(?!)'})`;
}
