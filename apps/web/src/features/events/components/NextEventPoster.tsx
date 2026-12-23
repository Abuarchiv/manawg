import { useLocale, useTranslations } from 'next-intl';
import { LEAD_CARD, LEAD_WORDS, LeadPhoto } from '@/components/wg/lead-card';
import { useDayText } from '@/core/hooks/use-day-text';
import { MS_PER_DAY } from '@/core/utils/time';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import { EventObject, titleSize } from '@/features/events/components/EventStage';
import { recurrenceLabel } from '@/features/events/components/recurrence-label';
import { useEventTimes } from '@/features/events/components/use-day-text';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/** The next event: its day, what it is about and the thing. */
export function NextEventPoster({
	occurrence,
	event,
	today,
	onSelect,
}: {
	occurrence: EventOccurrence;
	/** The event behind it, for its rule. */
	event: CalendarEvent | undefined;
	today: Date;
	onSelect: (occurrence: EventOccurrence, picture: HTMLElement | null) => void;
}) {
	const t = useTranslations('events');
	const locale = useLocale() as Locale;
	const render = useMessage();
	const dayText = useDayText();
	const { title, location } = occurrence;
	const start = eventDateForDisplay(occurrence.startsAt, occurrence.allDay);
	const startDay = new Date(start).setHours(0, 0, 0, 0);
	const inDays = Math.round((startDay - today.getTime()) / MS_PER_DAY);
	// Today and tomorrow are already words in the day itself.
	const relative = inDays > 1 && inDays < 7;
	const times = useEventTimes()(occurrence);
	const facts = [
		location,
		event?.recurrence && render(recurrenceLabel(event.recurrence)).toLowerCase(),
	].filter(Boolean);
	return (
		<section aria-labelledby="calendar-next-heading" className="@container min-w-0">
			<h2 id="calendar-next-heading" className="sr-only">
				{t('page.nextEvent')}
			</h2>
			<button
				type="button"
				onClick={(click) => onSelect(occurrence, click.currentTarget.querySelector('img'))}
				className={cn(
					LEAD_CARD,
					'w-full justify-between gap-3 bg-secondary text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-transform motion-safe:duration-200 motion-safe:active:scale-[0.97]',
				)}
			>
				<span className={cn(LEAD_WORDS, 'flex min-w-0 flex-col gap-0.5')}>
					<span className="text-meta text-muted-foreground first-letter:uppercase">
						{relative
							? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(inDays, 'day')
							: dayText(start)}
					</span>
					<span
						className="line-clamp-3 leading-[1.15] font-cut [overflow-wrap:anywhere]"
						style={titleSize(title, 0.56)}
					>
						{title}
					</span>
				</span>
				<span
					className={cn(
						LEAD_WORDS,
						'line-clamp-3 text-meta break-words text-muted-foreground first-letter:uppercase',
					)}
				>
					{[relative && dayText(start), times.range ?? times.from, ...facts]
						.filter(Boolean)
						.join(', ')}
				</span>
				<LeadPhoto>
					<EventObject title={title} date={start} />
				</LeadPhoto>
			</button>
		</section>
	);
}
