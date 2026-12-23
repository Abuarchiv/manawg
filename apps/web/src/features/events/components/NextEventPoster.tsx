import { useLocale, useTranslations } from 'next-intl';
import { useDayText } from '@/core/hooks/use-day-text';
import { MS_PER_DAY } from '@/core/utils/time';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import { CalendarLeaf } from '@/features/events/components/CalendarLeaf';
import { EVENT_GROUND } from '@/features/events/components/EntryPicture';
import { EventObject, GroundLight, titleSize } from '@/features/events/components/EventStage';
import { recurrenceLabel } from '@/features/events/components/recurrence-label';
import { useEventTimes } from '@/features/events/components/use-day-text';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { eventThing } from '@/shared/things';

/** The next event as a ticket: the day on its stub, beside the seam what it is about. */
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
				className={cn(
					'group/poster relative isolate flex min-h-29 w-full min-w-0 items-stretch overflow-hidden rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-transform motion-safe:duration-200 motion-safe:active:scale-[0.97]',
					EVENT_GROUND,
				)}
			>
				<GroundLight />
				{/* The stub of the ticket, torn off along the seam. */}
				<span className="relative flex shrink-0 items-center border-r-2 border-dashed border-current/40 px-4 before:absolute before:-top-2 before:-right-2.25 before:size-4 before:rounded-full before:bg-background after:absolute after:-right-2.25 after:-bottom-2 after:size-4 after:rounded-full after:bg-background @max-[14rem]:hidden">
					<CalendarLeaf
						date={start}
						weekday
						width="3.5rem"
						className="-rotate-4 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-active/poster:rotate-3"
					/>
				</span>
				<span
					className={cn(
						'flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-3 pr-4 pl-4.5',
						pictured && '@min-[19rem]:pr-24',
					)}
				>
					<span className="text-meta font-semibold first-letter:uppercase">
						{inDays < 7
							? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(inDays, 'day')
							: dayText(start)}
					</span>
					<span
						className="line-clamp-3 pb-[0.1em] leading-[1.1] font-extrabold tracking-[-0.03em] [overflow-wrap:anywhere]"
						style={titleSize(title, pictured ? 0.44 : 0.62, 1.5)}
					>
						{title}
					</span>
					<span className="line-clamp-2 text-meta font-medium break-words first-letter:uppercase">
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
							box={112}
							base={370}
							className="motion-safe:animate-story-thing"
						/>
					</span>
				)}
			</button>
		</section>
	);
}
