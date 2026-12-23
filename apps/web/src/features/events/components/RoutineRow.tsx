import { useLocale, useTranslations } from 'next-intl';
import { useRef } from 'react';
import type { CalendarRowContext } from '@/features/events/components/CalendarEntryRow';
import { EVENT_GROUND, EventPicture } from '@/features/events/components/EntryPicture';
import { recurrenceLabel } from '@/features/events/components/recurrence-label';
import { useDayText } from '@/features/events/components/use-day-text';
import {
	type EventOccurrence,
	eventDateForDisplay,
	formatEventTimeOfDay,
} from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

/** An event that comes round every day or week, once for the whole month with its dates as tiles. */
export function RoutineRow({
	dates,
	eventsById,
	onSelect,
}: Pick<CalendarRowContext, 'eventsById' | 'onSelect'> & { dates: readonly EventOccurrence[] }) {
	const t = useTranslations('events.agenda');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const dayText = useDayText();
	const pictureRef = useRef<HTMLSpanElement>(null);
	const first = dates[0];
	if (!first) return null;
	const day = (occurrence: EventOccurrence) =>
		eventDateForDisplay(occurrence.startsAt, occurrence.allDay);
	const weekdays = new Set(dates.map((occurrence) => day(occurrence).getDay()));
	const rule = eventsById.get(first.eventId)?.recurrence;
	const rhythm =
		weekdays.size === 1
			? t(`onWeekday.${WEEKDAYS[day(first).getDay()] ?? 'sun'}`)
			: render(recurrenceLabel(rule)).toLowerCase();
	return (
		<div className="flex min-w-0 gap-3.5 pt-2 pb-1">
			<span
				ref={pictureRef}
				aria-hidden
				className={cn(
					'mt-1 flex size-[56px] shrink-0 items-center justify-center rounded-full',
					EVENT_GROUND,
				)}
			>
				<EventPicture title={first.title} size={56} />
			</span>
			<div className="@container flex min-w-0 flex-1 flex-col gap-0.5">
				<p className="text-body font-semibold break-words @max-[10rem]:hyphens-auto">
					{first.title}
				</p>
				<p className="text-meta break-words text-muted-foreground">
					{[rhythm, render(formatEventTimeOfDay(first, locale)), first.location]
						.filter(Boolean)
						.join(', ')}
				</p>
				<ul className="-mr-4 flex gap-1.5 overflow-x-auto py-1.5 pr-4 [scrollbar-width:none]">
					{dates.map((occurrence) => {
						const date = day(occurrence);
						return (
							<li key={occurrence.startsAt} className="shrink-0">
								<button
									type="button"
									aria-label={`${first.title}, ${dayText(date)}`}
									onClick={() =>
										onSelect(occurrence, pictureRef.current?.querySelector('img') ?? null)
									}
									className="flex min-h-11 min-w-11 flex-col items-center justify-center rounded-lg bg-secondary px-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:active:scale-[0.94]"
								>
									{weekdays.size > 1 && (
										<span className="text-xs font-medium">
											{dateTimeFormat(locale, { weekday: 'short' }).format(date).replace('.', '')}
										</span>
									)}
									<span className="text-body leading-5 font-bold">{date.getDate()}</span>
								</button>
							</li>
						);
					})}
				</ul>
			</div>
		</div>
	);
}
