import type { Locale } from '@/shared/i18n/locale';

/** What an amount field takes from the keyboard: digits and separators, and no third decimal. */
export function typedAmount(next: string, previous: string, locale: Locale): string {
	const text = next.replace(/[^\d.,\s]/g, '').trim();
	return (locale === 'en' ? /\.\d{3,}$/ : /,\d{3,}$/).test(text) ? previous : text;
}
