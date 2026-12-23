'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useEffect } from 'react';
import {
	CalendarEntryRow,
	type CalendarRowContext,
} from '@/features/events/components/CalendarEntryRow';
import {
	type CalendarEntry,
	groupByDay,
	isRoutine,
	routineDates,
	sameTimeEntries,
} from '@/features/events/components/calendar-entries';
import { NextEventPoster } from '@/features/events/components/NextEventPoster';
import { RoutineRow } from '@/features/events/components/RoutineRow';
import { useDayText } from '@/features/events/components/use-day-text';
import { isSameDay } from '@/features/events/event-display';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

/** The chosen day: a time column and everything on that day. */
export function CalendarDay({
	day,
	entries,
	today,
	failed,
	highlightEventId,
	action,
	...row
}: CalendarRowContext & {
	day: Date;
	entries: CalendarEntry[];
	today: Date;
	/** Without loaded events an empty day says nothing. */
	failed: boolean;
	/** Event from the push link (`?highlight=`). */
	highlightEventId: string | null;
	action?: ReactNode;
}) {
	const t = useTranslations('events.month');
	const dayText = useDayText();

	// Only a push link asks for this one row; a tap on a day must not move the grid under the finger.
	useEffect(() => {
		if (highlightEventId) {
			document.getElementById(`event-${highlightEventId}`)?.scrollIntoView({ block: 'nearest' });
		}
	}, [highlightEventId]);

	return (
		<section aria-label={t('dayListLabel')} className="@container flex min-w-0 flex-col gap-1">
			<div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
				<h2 className="min-w-0 first-letter:uppercase">{dayText(day)}</h2>
				{action}
			</div>
			{entries.length > 0 ? (
				<ul
					key={day.getTime()}
					className="flex min-w-0 flex-col motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3"
				>
					{entries.map((entry) => {
						const linked = entry.kind === 'event' && entry.occurrence.eventId === highlightEventId;
						return (
							<li
								key={entry.key}
								id={linked ? `event-${highlightEventId}` : undefined}
								className={linked ? '-mx-2 scroll-mb-4 rounded-2xl bg-lemon px-2' : undefined}
							>
								<CalendarEntryRow entry={entry} day={day} todayStart={today} {...row} />
							</li>
						);
					})}
				</ul>
			) : (
				!failed && <p className="py-1 text-muted-foreground">{t('noEvents')}</p>
			)}
		</section>
	);
}

/** What comes next, day by day: the day once as a leaf on the left, its entries next to it. */
export function CalendarAgenda({
	heading,
	headingHidden = false,
	entries,
	from,
	today,
	next,
	foldRoutines = false,
	action,
	...row
}: CalendarRowContext & {
	heading: string;
	/** Only for screen readers where the month above already says it. */
	headingHidden?: boolean;
	entries: CalendarEntry[];
	/** First day of the shown range. */
	from: Date;
	today: Date;
	/** The next event, shown large; what is due before its day today still stands above it. */
	next?: EventOccurrence | undefined;
	/** A month away the dates of a routine are one row, not a line each. */
	foldRoutines?: boolean;
	action?: ReactNode;
}) {
	const t = useTranslations('events');
	const locale = useLocale() as Locale;
	const dayText = useDayText();
	const routines = foldRoutines ? routineDates(entries, row.eventsById) : [];
	const sameTime = next ? sameTimeEntries(entries, next) : [];
	// What the poster and the rows right below it already show is not repeated further down.
	const rest = entries.filter(
		(entry) =>
			!sameTime.includes(entry) &&
			!(entry.kind === 'event' && entry.occurrence === next) &&
			!(foldRoutines && isRoutine(entry, row.eventsById)),
	);
	const days = groupByDay(rest, from);
	const posterDay = next && eventDateForDisplay(next.startsAt, next.allDay);
	const empty = days.length + routines.length === 0;
	const first = days[0]?.date;
	const todayFirst = Boolean(
		first && isSameDay(first, today) && posterDay && !isSameDay(posterDay, today),
	);
	const dayItems = days.map(({ date, entries: dayEntries }, index) => {
		const previous = days[index - 1]?.date ?? from;
		return (
			<li key={date.toISOString()} className="flex min-w-0 flex-col">
				{previous.getMonth() !== date.getMonth() && (
					<p aria-hidden className="pt-5 pb-1 text-xl font-bold first-letter:uppercase">
						{dateTimeFormat(locale, { month: 'long' }).format(date)}
					</p>
				)}
				<div className="flex min-w-0 gap-3.5 @max-[14rem]:flex-col @max-[14rem]:gap-0">
					<h3 className="shrink-0 pt-2.5">
						<span className="sr-only">{dayText(date)}</span>
						<span
							aria-hidden
							className={cn(
								'flex min-h-13 w-12 flex-col items-center justify-center rounded-lg',
								isSameDay(date, today) ? 'bg-yellow text-on-yellow' : 'bg-secondary',
							)}
						>
							<span className="text-xs font-medium first-letter:uppercase">
								{dateTimeFormat(locale, { weekday: 'short' }).format(date).replace('.', '')}
							</span>
							<span className="text-lg leading-5 font-bold">{date.getDate()}</span>
						</span>
					</h3>
					<ul aria-label={dayText(date)} className="flex min-w-0 flex-1 flex-col">
						{dayEntries.map((entry) => (
							<li key={entry.key}>
								<CalendarEntryRow entry={entry} todayStart={today} {...row} />
							</li>
						))}
					</ul>
				</div>
			</li>
		);
	});
	const later = todayFirst ? dayItems.slice(1) : dayItems;
	return (
		<section
			aria-labelledby="calendar-upcoming-heading"
			// Where a large text size leaves no room for columns, the day stands above its entries.
			className="@container flex min-w-0 flex-col gap-1"
		>
			{todayFirst && <ul className="-mt-2 flex min-w-0 flex-col">{dayItems[0]}</ul>}
			{next && (
				<div className={cn('flex min-w-0 flex-col pb-4', todayFirst && 'pt-2')}>
					<NextEventPoster
						occurrence={next}
						event={row.eventsById.get(next.eventId)}
						today={today}
						onSelect={row.onSelect}
					/>
					{sameTime.length > 0 && (
						<>
							<h3 className="pt-4 text-body font-semibold">{t('agenda.sameTime')}</h3>
							<ul className="flex min-w-0 flex-col">
								{sameTime.map((entry) => (
									<li key={entry.key}>
										<CalendarEntryRow entry={entry} todayStart={today} {...row} />
									</li>
								))}
							</ul>
						</>
					)}
				</div>
			)}
			<div
				className={
					(headingHidden || (next && empty)) && !action
						? 'sr-only'
						: 'flex min-w-0 items-center justify-between gap-3'
				}
			>
				<h2 id="calendar-upcoming-heading" className="min-w-0">
					{heading}
				</h2>
				{action}
			</div>
			{empty && !next && <p className="py-1 text-muted-foreground">{t('month.noEvents')}</p>}
			{later.length > 0 && <ul className="flex min-w-0 flex-col">{later}</ul>}
			{routines.length > 0 && (
				<>
					<h3 className="pt-5 text-xl font-bold">{t('agenda.routines')}</h3>
					<ul className="flex min-w-0 flex-col">
						{routines.map((dates) => (
							<li key={dates[0]?.eventId}>
								<RoutineRow dates={dates} {...row} />
							</li>
						))}
					</ul>
				</>
			)}
		</section>
	);
}
