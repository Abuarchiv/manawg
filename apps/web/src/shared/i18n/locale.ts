type LanguageInfo = {
	/** Endonym, never translated. */
	name: string;
	/** Value of `<html lang>`. */
	html: string;
	/** BCP 47 tag for `Intl`. */
	intl: string;
	/** Tesseract model. */
	ocr: string;
	/** How a day and month read without a year: "06.10.", "6/10" or "6 Oct". */
	dayMonth: 'padded' | 'numeric' | 'short-month';
};

/**
 * Every language the app offers; the rest derives from this. The file stays import-free so the
 * Drizzle schema can load it.
 */
export const LANGUAGES = {
	de: { name: 'Deutsch', html: 'de', intl: 'de-DE', ocr: 'deu', dayMonth: 'padded' },
	en: { name: 'English', html: 'en-GB', intl: 'en-GB', ocr: 'eng', dayMonth: 'short-month' },
	es: { name: 'Español', html: 'es-ES', intl: 'es-ES', ocr: 'spa', dayMonth: 'numeric' },
	fr: { name: 'Français', html: 'fr', intl: 'fr-FR', ocr: 'fra', dayMonth: 'short-month' },
	it: { name: 'Italiano', html: 'it', intl: 'it-IT', ocr: 'ita', dayMonth: 'short-month' },
	nl: { name: 'Nederlands', html: 'nl', intl: 'nl-NL', ocr: 'nld', dayMonth: 'short-month' },
	pl: { name: 'Polski', html: 'pl', intl: 'pl-PL', ocr: 'pol', dayMonth: 'short-month' },
	pt: { name: 'Português', html: 'pt-PT', intl: 'pt-PT', ocr: 'por', dayMonth: 'numeric' },
	tr: { name: 'Türkçe', html: 'tr', intl: 'tr-TR', ocr: 'tur', dayMonth: 'short-month' },
} as const satisfies Record<string, LanguageInfo>;

export type Locale = keyof typeof LANGUAGES;
export const LOCALES = Object.keys(LANGUAGES) as unknown as readonly [Locale, ...Locale[]];
export const DEFAULT_LOCALE: Locale = 'de';
/** For devices set to a language we do not offer: English is the usual second language. */
const FALLBACK_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'manawg_locale';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
	return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/**
 * The first Accept-Language entry by descending q whose primary subtag is a supported locale;
 * English when the device only names languages we do not offer.
 */
function fromAcceptLanguage(header: string | null | undefined): Locale | null {
	if (!header) return null;
	const entries = header.split(',').map((part, index) => {
		const [tag = '', ...params] = part.trim().split(';');
		const qParam = params.map((p) => p.trim()).find((p) => p.toLowerCase().startsWith('q='));
		const q = qParam ? Number(qParam.slice(2)) : 1;
		return { primary: tag.trim().toLowerCase().split('-')[0] ?? '', q, index };
	});
	const ranked = entries
		.filter((entry) => Number.isFinite(entry.q) && entry.q > 0)
		.sort((a, b) => b.q - a.q || a.index - b.index);
	const match = ranked.find((entry) => isLocale(entry.primary));
	if (match && isLocale(match.primary)) return match.primary;
	const namesLanguage = ranked.some((entry) => /^[a-z]{2,3}$/.test(entry.primary));
	const refusesFallback = entries.some((e) => e.primary === FALLBACK_LOCALE && e.q === 0);
	return namesLanguage && !refusesFallback ? FALLBACK_LOCALE : null;
}

export function resolveLocale(input: {
	cookie?: string | null | undefined;
	acceptLanguage?: string | null | undefined;
}): Locale {
	if (isLocale(input.cookie)) return input.cookie;
	return fromAcceptLanguage(input.acceptLanguage) ?? DEFAULT_LOCALE;
}

/** The `document.cookie` assignment that stores the choice; `Secure` unless served over plain http. */
export function localeCookie(locale: Locale): string {
	const insecure = globalThis.location?.protocol === 'http:';
	return `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax${insecure ? '' : '; Secure'}`;
}

/** Forgets the choice, so the device language decides again. */
export function clearLocaleCookie(): string {
	return `${LOCALE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

/** The locale the device asks for, the same way the server reads Accept-Language. */
export function deviceLocale(): Locale {
	const languages = globalThis.navigator?.languages?.length
		? globalThis.navigator.languages
		: [globalThis.navigator?.language ?? ''];
	return resolveLocale({ acceptLanguage: languages.join(',') });
}

/** Value of the `<html lang>` attribute; German stays the bare `de`. */
export function htmlLang(locale: Locale): string {
	return LANGUAGES[locale].html;
}

/** The `<html lang>` value of every supported locale, e.g. for the JSON-LD `inLanguage`. */
export function supportedHtmlLangs(): string[] {
	return LOCALES.map(htmlLang);
}

export function intlTag(locale: Locale): string {
	return LANGUAGES[locale].intl;
}

/** The `og:locale` form of the Intl tag: `en_GB`. */
export function ogLocale(locale: Locale): string {
	return intlTag(locale).replace('-', '_');
}

/**
 * Tesseract models to load. German and English are always among them, so that a German receipt
 * scanned on a device in another language still reads.
 */
export function ocrLanguages(locale: Locale): string {
	const base = ['deu', 'eng'];
	const own = LANGUAGES[locale].ocr;
	return (base.includes(own) ? base : [own, ...base]).join('+');
}

/** Day and month options in the date style of the language, see `LanguageInfo.dayMonth`. */
export function dayMonthOptions(locale: Locale, withYear = false): Intl.DateTimeFormatOptions {
	const year = withYear ? { year: 'numeric' as const } : {};
	const style = LANGUAGES[locale].dayMonth;
	if (style === 'padded') return { day: '2-digit', month: '2-digit', ...year };
	return { day: 'numeric', month: style === 'numeric' ? 'numeric' : 'short', ...year };
}
