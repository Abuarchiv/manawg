import { useLocale } from 'next-intl';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

/** A leaf torn off a wall calendar: the day of an event, and its picture where no photo fits. */
export function CalendarLeaf({
	date,
	weekday = false,
	width = '6rem',
	className,
}: {
	date: Date;
	/** Names the weekday instead of the month. */
	weekday?: boolean;
	/** CSS length; everything on the leaf grows with it. */
	width?: string;
	className?: string;
}) {
	const locale = useLocale() as Locale;
	const band = dateTimeFormat(locale, weekday ? { weekday: 'long' } : { month: 'short' })
		.format(date)
		.replace('.', '');
	return (
		<span
			aria-hidden
			className={cn(
				'flex aspect-square shrink-0 flex-col overflow-hidden rounded-[0.24em] bg-white text-center text-[#17181a] shadow-float',
				className,
			)}
			style={{ width, fontSize: width }}
		>
			<span className="bg-yellow py-[0.045em]">
				<span
					className="block leading-tight font-bold first-letter:uppercase tracking-[-0.02em]"
					// "Donnerstag" has to fit where "Montag" does.
					style={{ fontSize: `${Math.min(0.17, 1.58 / band.length)}em` }}
				>
					{band}
				</span>
			</span>
			<span className="flex flex-1 items-center justify-center pb-[0.03em]">
				<span className="text-[0.56em] leading-none font-extrabold tracking-[-0.06em]">
					{date.getDate()}
				</span>
			</span>
		</span>
	);
}
