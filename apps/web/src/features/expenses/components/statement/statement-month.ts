import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** "November 2026", or only the month with `parts`, for a YYYY-MM key. */
export function monthTitle(
	monthKey: string,
	locale: Locale,
	parts: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' },
): string {
	const [year, month] = monthKey.split('-').map(Number);
	return dateTimeFormat(locale, { ...parts, timeZone: 'UTC' }).format(
		new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, 1)),
	);
}
