import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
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

/** The next event as a ticket: the time as large as it gets, below the seam what it is about. */
export function NextEventPoster({
	occurrence,
	event,
	today,
	onSelect,
}: {
	occurrence: EventOccurrence;
	/** The event behind it, for its rule and who entered it. */
	event: CalendarEvent | undefined;
	today: Date;
	onSelect: (occurrence: EventOccurrence, picture: HTMLElement | null) => void;
}) {
	const t = useTranslations('events');
	const locale = useLocale() as Locale;
	const render = useMessage();
	const dayText = useDayText();
	const { members } = useWg();
	const { title, location } = occurrence;
	const start = eventDateForDisplay(occurrence.startsAt, occurrence.allDay);
	const startDay = new Date(start).setHours(0, 0, 0, 0);
	const inDays = Math.round((startDay - today.getTime()) / MS_PER_DAY);
	const times = useEventTimes()(occurrence);
	const creator = members.find((member) => member.id === event?.createdByMemberId);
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
					'group/poster relative isolate flex w-full min-w-0 flex-col items-stretch overflow-hidden rounded-2xl px-5 pt-4.5 pb-5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-transform motion-safe:duration-200 motion-safe:active:scale-[0.97]',
					EVENT_GROUND,
				)}
			>
				<GroundLight />
				<span className="flex min-w-0 items-start justify-between gap-3 @max-[14rem]:flex-col-reverse">
					<span className="flex min-w-0 flex-col">
						<span className="text-body font-semibold first-letter:uppercase">
							{inDays < 7
								? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(inDays, 'day')
								: dayText(start)}
						</span>
						<span className="text-[length:max(1.2rem,min(2.75rem,11.6cqw))] leading-[1.1] font-extrabold tracking-[-0.045em] first-letter:uppercase">
							{occurrence.allDay ? times.from : t('time.clock', { time: times.from })}
						</span>
						{times.until && <span className="text-body font-semibold">{times.until}</span>}
					</span>
					<CalendarLeaf
						date={start}
						weekday
						width="min(4.75rem, 21cqw)"
						className="mt-0.5 rotate-6 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-active/poster:-rotate-3"
					/>
				</span>
				<span
					aria-hidden
					className="relative -mx-5 my-4 border-t-2 border-dashed border-[#0a2540]/40 before:absolute before:-top-3 before:-left-3 before:size-6 before:rounded-full before:bg-background after:absolute after:-top-3 after:-right-3 after:size-6 after:rounded-full after:bg-background"
				/>
				<span
					className={cn(
						'relative flex min-w-0 flex-col items-start',
						pictured && 'min-h-36 max-w-[60%] @max-[14rem]:max-w-full',
					)}
				>
					<span
						className="line-clamp-4 max-w-full pb-[0.1em] leading-[1.08] font-extrabold tracking-[-0.035em] [overflow-wrap:anywhere]"
						style={titleSize(title, pictured ? 0.52 : 0.86, 2)}
					>
						{title}
					</span>
					{facts.length > 0 && (
						<span className="line-clamp-2 pt-0.5 text-body font-medium break-words">
							{facts.join(', ')}
						</span>
					)}
					{creator && (
						<span className="mt-auto flex min-w-0 items-center gap-2 pt-3 text-meta font-medium">
							<MemberAvatar name={creator.name} size={26} />
							<span className="min-w-0 break-words">
								{t('edit.createdBy', { name: creator.name })}
							</span>
						</span>
					)}
				</span>
				{pictured && (
					<span
						aria-hidden
						className="absolute right-0 bottom-0 -z-10 translate-x-[19%] translate-y-[10%] @max-[14rem]:hidden motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-active/poster:scale-110 motion-safe:group-active/poster:-rotate-4"
					>
						<EventObject
							title={title}
							date={start}
							box={208}
							base={370}
							className="motion-safe:animate-story-thing"
						/>
					</span>
				)}
			</button>
		</section>
	);
}
