import { useLocale, useTranslations } from 'next-intl';
import { CalendarLeaf } from '@/components/wg/CalendarLeaf';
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
import { eventThing } from '@/shared/things';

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
	const times = useEventTimes()(occurrence);
	const pictured = eventThing(title) !== undefined;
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
				className="group/poster relative isolate flex min-h-26 w-full min-w-0 items-stretch overflow-hidden rounded-3xl bg-secondary text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-transform motion-safe:duration-200 motion-safe:active:scale-[0.97]"
			>
				<span className="flex shrink-0 items-center pl-4 @max-[14rem]:hidden">
					<CalendarLeaf
						date={start}
						weekday
						width="3.5rem"
						className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-active/poster:rotate-3"
					/>
				</span>
				<span
					className={cn(
						'flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-3 pr-4 pl-4.5',
						pictured && '@min-[19rem]:pr-24',
					)}
				>
					<span className="text-meta text-muted-foreground first-letter:uppercase">
						{inDays < 7
							? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(inDays, 'day')
							: dayText(start)}
					</span>
					<span
						className="line-clamp-3 leading-[1.15] font-cut [overflow-wrap:anywhere]"
						style={titleSize(title, pictured ? 0.5 : 0.7, 1.375)}
					>
						{title}
					</span>
					<span className="line-clamp-2 text-meta text-muted-foreground break-words first-letter:uppercase">
						{[times.range ?? times.from, ...facts].join(', ')}
					</span>
				</span>
				{pictured && (
					<span
						aria-hidden
						className="absolute right-0 bottom-0 -z-10 translate-x-[14%] translate-y-[10%] @max-[19rem]:hidden motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-active/poster:scale-110 motion-safe:group-active/poster:-rotate-4"
					>
						<EventObject
							title={title}
							date={start}
							box={96}
							base={370}
							className="motion-safe:animate-story-thing"
						/>
					</span>
				)}
			</button>
		</section>
	);
}
