'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import { todayInputValue } from '@/core/utils/local-date';
import { type WeekStart, weekStartOf } from '@/core/utils/week-start';
import {
	buildDays,
	type ChoreOccurrence,
	type DayCell,
	dayKey,
	groupChoresByDay,
	pickInitialFocusIndex,
	sameDay,
} from '@/features/events/calendar-grid';
import { calendarEntries } from '@/features/events/components/calendar-entries';
import { EntryPicture, entryPhoto } from '@/features/events/components/EntryPicture';
import { SELECTED_DAY } from '@/features/events/components/selected';
import { useMonthSwipe } from '@/features/events/components/use-month-swipe';
import { type EventOccurrence, eventOverlapsCalendarDay } from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

/** As `Date.getDay()` counts them. */
const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const WEEK = 'grid grid-cols-7';
const MAX_MARKS = 2;

const weeksOf = (days: DayCell[]) =>
	Array.from({ length: Math.ceil(days.length / 7) }, (_, index) =>
		days.slice(index * 7, index * 7 + 7),
	);

/** Whether the event also runs on the day `days` away from this one. */
const runsOn = (occurrence: EventOccurrence, date: Date, days: number) =>
	eventOverlapsCalendarDay(
		occurrence,
		new Date(date.getFullYear(), date.getMonth(), date.getDate() + days),
	);

/**
 * What the day holds: photos side by side, a dot for an event without one, then a number. An event
 * over several days is a band below them and shows its photo once a week. A later round of a chore
 * is a small dot, as in the week above the plan.
 */
function DayMarks({
	day,
	expected,
	weekStart,
}: {
	day: DayCell;
	expected: boolean;
	weekStart: WeekStart;
}) {
	const locale = useLocale() as Locale;
	const before = day.occurrences.some((occurrence) => runsOn(occurrence, day.date, -1));
	const after = day.occurrences.some((occurrence) => runsOn(occurrence, day.date, 1));
	const entries = calendarEntries(
		day.occurrences.filter(
			(occurrence) => day.date.getDay() === weekStart || !runsOn(occurrence, day.date, -1),
		),
		day.chores,
	).sort((a, b) => Number(!entryPhoto(a, locale)) - Number(!entryPhoto(b, locale)));
	const shown = entries.length > MAX_MARKS ? 1 : entries.length;
	return (
		<span
			aria-hidden
			className="relative flex h-6 w-full items-center justify-center fill-mode-both motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in-0 motion-safe:zoom-in-50"
			// The pictures drop in day by day whenever a month opens.
			style={{ animationDelay: `${day.date.getDate() * 10}ms` }}
		>
			{(before || after) && (
				<span
					className={cn(
						'absolute -bottom-0.5 h-1 bg-[#7cc2ff]',
						// The border of the day's button is part of the way to the next one.
						before ? '-left-[2px]' : 'left-1/2',
						after ? '-right-[2px]' : 'right-1/2',
						!before && 'rounded-l-full',
						!after && 'rounded-r-full',
					)}
				/>
			)}
			{entries.slice(0, shown).map((entry) => (
				<span key={entry.key} className="relative @max-[22rem]:not-first:-ml-1">
					{entryPhoto(entry, locale) ? (
						<EntryPicture entry={entry} size={20} />
					) : (
						<span className="mx-0.5 block size-2 rounded-full bg-[#2272c9]" />
					)}
				</span>
			))}
			{entries.length > shown && (
				<span className="relative pl-0.5 text-xs font-bold">+{entries.length - shown}</span>
			)}
			{expected && entries.length === 0 && <span className="size-1.5 rounded-full bg-current" />}
		</span>
	);
}

/** The month before or after, beside the shown one while a finger moves it: only its numbers. */
function NeighbourMonth({
	month,
	weekStart,
	className,
}: {
	month: Date;
	weekStart: WeekStart;
	className: string;
}) {
	return (
		<div aria-hidden className={cn('absolute top-0 w-full', className)}>
			{weeksOf(buildDays(month, [], new Map(), weekStart)).map((week) => (
				<div key={week[0]?.date.toISOString()} className={WEEK}>
					{week.map((day) => (
						<span
							key={day.date.toISOString()}
							className={cn(
								'min-h-13 border-2 border-transparent pt-1.5 text-center text-[length:min(1.125rem,8.5cqw)] font-semibold',
								!day.inCurrentMonth && 'font-normal text-muted-foreground',
							)}
						>
							{day.date.getDate()}
						</span>
					))}
				</div>
			))}
		</div>
	);
}

export function CalendarMonth({
	month,
	today,
	occurrences,
	choreOccurrences,
	expected,
	selectedDay,
	onStep,
	onSelectDay,
	loading,
}: {
	month: Date;
	today: Date;
	occurrences: EventOccurrence[];
	/** Chore due dates in the visible grid; they get a picture like events. */
	choreOccurrences: readonly ChoreOccurrence[];
	/** Later rounds of the chores by `YYYY-MM-DD`. */
	expected: ReadonlyMap<string, readonly string[]>;
	selectedDay: Date | null;
	onStep: (months: 1 | -1) => void;
	onSelectDay: (day: Date) => void;
	loading: boolean;
}) {
	const t = useTranslations('events.month');
	const locale = useLocale() as Locale;
	const weekStart = weekStartOf(useWg().wg);
	const weekdays = [...WEEKDAY_KEYS.slice(weekStart), ...WEEKDAY_KEYS.slice(0, weekStart)];
	const fullDateFormat = dateTimeFormat(locale, {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	});
	const isExpected = (day: DayCell) => expected.has(todayInputValue(day.date));
	const days = useMemo(
		() => buildDays(month, occurrences, groupChoresByDay(choreOccurrences), weekStart),
		[month, occurrences, choreOccurrences, weekStart],
	);
	const swipe = useMonthSwipe(onStep);

	// Turned by a button, the new month slides in from its side; the first one just stands there.
	const [shown, setShown] = useState<{ month: Date; from: 'left' | 'right' | null }>({
		month,
		from: null,
	});
	if (shown.month !== month) {
		setShown({ month, from: swipe.arrived ? null : month > shown.month ? 'right' : 'left' });
	}

	const [focusedIndex, setFocusedIndex] = useState<number>(() =>
		pickInitialFocusIndex(days, selectedDay, today, month),
	);
	const gridRef = useRef<HTMLTableElement>(null);
	const shouldFocusRef = useRef(false);

	// Reset roving focus with the new month and restore it after keyboard navigation. Events that
	// load for the month change `days` but not the dates, so they keep the focus where it is.
	const focusResetKeyRef = useRef('');
	useEffect(() => {
		const resetKey = [month, selectedDay, today].map((d) => (d ? dayKey(d) : '')).join('|');
		if (resetKey === focusResetKeyRef.current) return;
		focusResetKeyRef.current = resetKey;
		const nextFocusedIndex = pickInitialFocusIndex(days, selectedDay, today, month);
		setFocusedIndex(nextFocusedIndex);
		if (!shouldFocusRef.current) return;
		shouldFocusRef.current = false;
		gridRef.current?.querySelectorAll<HTMLElement>('[data-day-cell]')[nextFocusedIndex]?.focus();
	}, [days, selectedDay, today, month]);

	useEffect(() => {
		if (!shouldFocusRef.current) return;
		shouldFocusRef.current = false;
		const cells = gridRef.current?.querySelectorAll<HTMLElement>('[data-day-cell]');
		cells?.[focusedIndex]?.focus();
	}, [focusedIndex]);

	const move = useCallback(
		(next: number): void => {
			shouldFocusRef.current = true;
			const from = days[focusedIndex]?.date;
			if (days[next] || !from) setFocusedIndex(next);
			// Past the first or last week the arrows turn the page, as a tap on such a day does.
			else {
				onSelectDay(
					new Date(from.getFullYear(), from.getMonth(), from.getDate() + next - focusedIndex),
				);
			}
		},
		[days, focusedIndex, onSelectDay],
	);

	const handleKeyDown = useCallback(
		(event: KeyboardEvent<HTMLElement>): void => {
			const target = event.target as HTMLElement;
			if (!target.hasAttribute('data-day-cell')) return;
			const weekStart = Math.floor(focusedIndex / 7) * 7;
			const nextIndex: Record<string, number> = {
				ArrowLeft: focusedIndex - 1,
				ArrowRight: focusedIndex + 1,
				ArrowUp: focusedIndex - 7,
				ArrowDown: focusedIndex + 7,
				Home: weekStart,
				End: weekStart + 6,
			};
			const next = nextIndex[event.key];
			if (next !== undefined) {
				event.preventDefault();
				move(next);
			} else if (event.key === 'PageUp' || event.key === 'PageDown') {
				event.preventDefault();
				shouldFocusRef.current = true;
				onStep(event.key === 'PageUp' ? -1 : 1);
			}
		},
		[focusedIndex, move, onStep],
	);

	function handleGridClick(event: React.MouseEvent<HTMLElement>): void {
		const iso = (event.target as HTMLElement).closest<HTMLElement>('[data-day-cell]')?.dataset
			.dayDate;
		if (!iso) return;
		const day = new Date(iso);
		// A day of the next or previous month turns the page, which replaces the tapped button.
		if (day.getMonth() !== month.getMonth()) shouldFocusRef.current = true;
		onSelectDay(day);
	}

	const monthAway = (months: number) => new Date(month.getFullYear(), month.getMonth() + months, 1);

	return (
		// Wider than the page column, and with a fixed edge: seven 44 px targets fit next to each other
		// at 320 px, whatever the text size.
		<div className="@container -mx-4 touch-pan-y overflow-x-clip px-[4px]" {...swipe.handlers}>
			{/* Stands still while the months move below it; the table names its columns itself. */}
			<div aria-hidden className={WEEK}>
				{weekdays.map((key) => (
					<span
						key={key}
						className="py-1.5 text-center text-[min(0.75rem,6vw)] font-medium text-muted-foreground"
					>
						{t(`weekdays.${key}`)}
					</span>
				))}
			</div>
			<div ref={swipe.pageRef} className="relative">
				{swipe.moving && (
					<>
						<NeighbourMonth month={monthAway(-1)} weekStart={weekStart} className="right-full" />
						<NeighbourMonth month={monthAway(1)} weekStart={weekStart} className="left-full" />
					</>
				)}
				<table
					key={dayKey(month)}
					ref={gridRef}
					aria-busy={loading || undefined}
					// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: Calendar uses the existing roving-tabindex grid controller.
					role="grid"
					aria-label={t('gridLabel', {
						month: dateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month),
					})}
					className={cn(
						'w-full table-fixed border-separate border-spacing-0',
						shown.from &&
							'motion-safe:animate-in motion-safe:duration-200 motion-safe:ease-out motion-safe:fade-in-0',
						shown.from === 'right' && 'motion-safe:slide-in-from-right-24',
						shown.from === 'left' && 'motion-safe:slide-in-from-left-24',
					)}
					onKeyDown={handleKeyDown}
					onClick={handleGridClick}
				>
					<thead>
						<tr>
							{weekdays.map((key) => (
								<th key={key} scope="col" className="p-0">
									<span className="sr-only">{t(`weekdays.${key}`)}</span>
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{weeksOf(days).map((week, weekIndex) => {
							// A week without entries only needs its numbers.
							const marked = week.some(
								(day) => day.occurrences.length + day.chores.length > 0 || isExpected(day),
							);
							return (
								<tr key={week[0]?.date.toISOString()}>
									{week.map((day, dayIndex) => {
										const isToday = sameDay(day.date, today);
										const isSelected = selectedDay !== null && sameDay(day.date, selectedDay);
										return (
											<td
												key={day.date.toISOString()}
												// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: Grid cells are required for selection semantics; the child button handles keyboard interaction.
												role="gridcell"
												aria-selected={isSelected}
												tabIndex={-1}
												className="p-0"
											>
												<button
													type="button"
													data-day-cell
													data-day-date={day.date.toISOString()}
													tabIndex={weekIndex * 7 + dayIndex === focusedIndex ? 0 : -1}
													aria-label={t('dayLabel', {
														date: fullDateFormat.format(day.date),
														events: day.occurrences.length,
														hasChores: day.chores.length > 0 || isExpected(day) ? 'yes' : 'no',
													})}
													aria-current={isToday ? 'date' : undefined}
													className={cn(
														'flex w-full flex-col items-center rounded-xl border-2 border-transparent forced-colors:border-[Canvas] text-[length:min(1.125rem,8.5cqw)] leading-7 font-semibold outline-none select-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:active:scale-90',
														marked ? 'min-h-15 pt-0.5' : 'min-h-11 justify-center',
														!day.inCurrentMonth && 'font-normal text-muted-foreground',
														isSelected && ['font-bold', SELECTED_DAY],
														// Chosen or not: the outline is what tells today from the other days.
														isToday && 'border-foreground forced-colors:border-[CanvasText]',
													)}
												>
													{day.date.getDate()}
													{marked && (
														<DayMarks day={day} expected={isExpected(day)} weekStart={weekStart} />
													)}
												</button>
											</td>
										);
									})}
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</div>
	);
}
