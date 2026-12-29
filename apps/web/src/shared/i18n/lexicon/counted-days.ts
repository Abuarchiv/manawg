import type { Locale } from '../locale';

/** "in 1 day", and "in # days" for more. Hermes has no `Intl.RelativeTimeFormat` to ask. */
export const COUNTED_DAYS: Record<Locale, readonly [string, string]> = {
	de: ['in 1 Tag', 'in # Tagen'],
	en: ['in 1 day', 'in # days'],
	es: ['dentro de 1 día', 'dentro de # días'],
	fr: ['dans 1 jour', 'dans # jours'],
	it: ['tra 1 giorno', 'tra # giorni'],
	nl: ['over 1 dag', 'over # dagen'],
	pl: ['za 1 dzień', 'za # dni'],
	pt: ['dentro de 1 dia', 'dentro de # dias'],
	tr: ['1 gün sonra', '# gün sonra'],
};
