import { formatDay } from '@/features/chores/components/chore-dates';
import type { Locale } from '@/shared/i18n/locale';

/** "Mi., 30. Dez.", the one way the start page names a day. A line never breaks inside of it. */
export const dayLabel = (iso: string, locale: Locale, zone: string): string =>
	formatDay(iso, locale, zone, { weekday: 'short', day: 'numeric', month: 'short' }).replace(
		/ /g,
		'\u00a0',
	);
