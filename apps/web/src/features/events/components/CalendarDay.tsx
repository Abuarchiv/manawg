'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect } from 'react';
import { useDayText } from '@/core/hooks/use-day-text';
import {
	CalendarEntryRow,
	type CalendarRowContext,
} from '@/features/events/components/CalendarEntryRow';
import type { CalendarEntry } from '@/features/events/components/calendar-entries';

/** The chosen day: a time column and everything on that day. */
export function CalendarDay({
	day,
	entries,
	expected,
	today,
	failed,
	highlightEventId,
	action,
	children,
	...row
}: CalendarRowContext & {
	day: Date;
	entries: CalendarEntry[];
	/** Chores whose rhythm reaches this day after their next round. */
	expected: string[];
	today: Date;
	/** Without loaded events an empty day says nothing. */
	failed: boolean;
	/** Event from the push link (`?highlight=`). */
	highlightEventId: string | null;
	action?: ReactNode;
	/** What holds for the whole day, above its entries. */
	children?: ReactNode;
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
			{children}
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
								className={linked ? '-mx-2 scroll-mb-4 rounded-2xl bg-brand-soft px-2' : undefined}
							>
								<CalendarEntryRow entry={entry} day={day} todayStart={today} {...row} />
							</li>
						);
					})}
				</ul>
			) : (
				!failed &&
				expected.length === 0 && <p className="py-1 text-muted-foreground">{t('noEvents')}</p>
			)}
			{expected.length > 0 && (
				<p className="py-1 text-meta text-muted-foreground">
					{t('expected', { chores: expected.join(', ') })}
				</p>
			)}
		</section>
	);
}
