import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useWg } from '@/components/wg/WgContextProvider';
import { useDayText } from '@/core/hooks/use-day-text';
import { type Appointment, appointmentDate } from '@/features/announcements/appointment';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

/** A leaf torn off a calendar, the same in light and dark. */
export function DateLeaf({ date, className }: { date: Date; className?: string }) {
	const locale = useLocale() as Locale;
	return (
		<span
			aria-hidden
			className={cn(
				'flex size-11 shrink-0 flex-col overflow-hidden rounded-md bg-white text-center text-[#17181a] shadow-float',
				className,
			)}
		>
			<span className="bg-yellow py-px text-[0.6875rem] leading-tight font-bold first-letter:uppercase">
				{dateTimeFormat(locale, { month: 'short' }).format(date).replace('.', '')}
			</span>
			<span className="flex flex-1 items-center justify-center text-xl leading-none font-extrabold tracking-[-0.04em]">
				{date.getDate()}
			</span>
		</span>
	);
}

/** When something is, in words; leads to the calendar of the flat. */
export function PostDate({
	appointment,
	className,
}: {
	appointment: Appointment;
	className?: string;
}) {
	const t = useTranslations('pinboard.appointment');
	const locale = useLocale() as Locale;
	const { wg } = useWg();
	const dayText = useDayText();
	const date = appointmentDate(appointment);
	const day = dayText(date);
	const time = appointment.time
		? t('time', {
				time: dateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date),
			})
		: t('allDay');
	return (
		<Link
			href={`/wg/${encodeURIComponent(wg.shareCode)}/calendar`}
			aria-label={t('open', { date: `${day}, ${time}` })}
			// Above the button that covers the post.
			className={cn(
				'relative flex w-fit max-w-full min-w-0 items-center gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]',
				className,
			)}
		>
			<DateLeaf date={date} />
			<span className="flex min-w-0 flex-col leading-tight [overflow-wrap:anywhere]">
				<span className="text-body font-semibold first-letter:uppercase">{day}</span>
				<span className="text-sm text-muted-foreground">{time}</span>
			</span>
		</Link>
	);
}
