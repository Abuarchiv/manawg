import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { CalendarLeaf } from '@/components/wg/CalendarLeaf';
import { useWg } from '@/components/wg/WgContextProvider';
import { useDayText } from '@/core/hooks/use-day-text';
import { type Appointment, appointmentDate } from '@/features/announcements/appointment';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** When something is, in words; leads to the calendar of the flat. */
export function PostDate({ appointment }: { appointment: Appointment }) {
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
			className="relative flex w-fit max-w-full min-w-0 items-center gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
		>
			<CalendarLeaf date={date} width="2.75rem" />
			<span className="flex min-w-0 flex-col leading-tight [overflow-wrap:anywhere]">
				<span className="text-body font-semibold first-letter:uppercase">{day}</span>
				<span className="text-sm text-muted-foreground">{time}</span>
			</span>
		</Link>
	);
}
