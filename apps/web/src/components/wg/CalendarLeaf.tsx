import { useLocale } from 'next-intl';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** A leaf torn off a wall calendar: the day of an event, and its picture where no photo fits. */
export function CalendarLeaf({
	date,
	width = '6rem',
}: {
	date: Date;
	/** CSS length; everything on the leaf grows with it. */
	width?: string;
}) {
	const locale = useLocale() as Locale;
	const month = dateTimeFormat(locale, { month: 'short' }).format(date).replace('.', '');
	return (
		<span
			aria-hidden
			className="flex aspect-square shrink-0 flex-col overflow-hidden rounded-[0.24em] bg-white text-center text-[#17181a] shadow-float"
			style={{ width, fontSize: width }}
		>
			<span className="bg-brand text-on-brand py-[0.045em]">
				<span className="block text-[0.2em] leading-tight font-bold first-letter:uppercase">
					{month}
				</span>
			</span>
			<span className="flex flex-1 items-center justify-center pb-[0.03em]">
				<span className="text-[0.56em] leading-none font-cut">{date.getDate()}</span>
			</span>
		</span>
	);
}
