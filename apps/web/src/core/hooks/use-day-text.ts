import { useLocale, useTranslations } from 'next-intl';
import { yearIfFar } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** A day in words: "Heute, 23. Dezember" or "Fr., 25. Dez."; the year only where it is in doubt. */
export function useDayText(): (date: Date, width?: 'short' | 'long') => string {
	const t = useTranslations('common.time');
	const locale = useLocale() as Locale;
	return (date, width = 'long') => {
		const now = new Date();
		const isDay = (offset: number) =>
			date.toDateString() ===
			new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset).toDateString();
		const near = isDay(0)
			? 'todayDate'
			: isDay(1)
				? 'tomorrowDate'
				: isDay(-1)
					? 'yesterdayDate'
					: null;
		const text = dateTimeFormat(locale, {
			...(near ? {} : { weekday: width }),
			day: 'numeric',
			month: width,
			...yearIfFar(date, now),
		})
			.format(date)
			// The number of the day stays with its month.
			.replace(/(\d+\.?) (?=\p{L})/u, '$1\u00a0');
		return near ? t(near, { date: text }) : text;
	};
}
