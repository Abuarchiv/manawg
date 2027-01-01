'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import { useTodayInputValue } from '@/core/hooks/use-today-input-value';
import { apiFetch } from '@/core/infra/api-client';
import { todayInputValue } from '@/core/utils/local-date';
import { CHORES_HEADING_ID } from '@/features/chores/components/ChoresHeader';
import { CalendarEntryRow } from '@/features/events/components/CalendarEntryRow';
import {
	type CalendarEntry,
	calendarEntries,
	entriesOfDay,
	groupByDay,
} from '@/features/events/components/calendar-entries';
import { TimeZoneNotice } from '@/features/events/components/TimeZoneNotice';
import type { EventOccurrence } from '@/features/events/events';
import { useCalendarPage } from '@/features/events/hooks/use-calendar-page';
import { whenOnline } from '@/shared/lib/when-online';

const EventCreateModal = dynamic(
	whenOnline(() =>
		import('@/features/events/components/EventCreateModal').then(
			(module) => module.EventCreateModal,
		),
	),
	{ ssr: false },
);
const EventSheet = dynamic(
	whenOnline(() =>
		import('@/features/events/components/EventSheet').then((module) => module.EventSheet),
	),
	{ ssr: false },
);

/**
 * The events of the next 30 days as rows by day, and the sheets to read, change and create one.
 * `dayKeys` are the days of the calendar above the plan.
 */
export function usePlanEvents(dayKeys: readonly string[]) {
	const { wg, identity, isAdmin } = useWg();
	const todayValue = useTodayInputValue();
	const today = useMemo(() => new Date(`${todayValue}T00:00`), [todayValue]);
	const month = useMemo(() => new Date(today.getFullYear(), today.getMonth(), 1), [today]);
	const calendar = useCalendarPage(month);
	const [picture, setPicture] = useState<HTMLElement | null>(null);
	const [createDay, setCreateDay] = useState<Date>(today);
	const rowRef = useRef<Element | null>(null);
	const { editing, eventsById, upcomingOccurrences, selectOccurrence } = calendar;

	// A link to an event opens it; one beyond the loaded days is read on its own.
	const searchParams = useSearchParams();
	const linkedId = searchParams.get('event');
	/** Which date of a series is meant. */
	const linkedStart = searchParams.get('at');
	const openedRef = useRef<string | null>(null);
	const { loading, openEvent } = calendar;
	useEffect(() => {
		if (!linkedId || loading || openedRef.current === `${linkedId} ${linkedStart}`) return;
		openedRef.current = `${linkedId} ${linkedStart}`;
		const dates = upcomingOccurrences.filter(({ eventId }) => eventId === linkedId);
		const linked = dates.find(({ startsAt }) => startsAt === linkedStart) ?? dates[0];
		if (linked) selectOccurrence(linked);
		else
			void apiFetch<{ event: Parameters<typeof openEvent>[0] }>(
				`/api/wg/${encodeURIComponent(wg.shareCode)}/events/${encodeURIComponent(linkedId)}`,
				{ memberId: identity.memberId },
			).then((res) => res.ok && openEvent(res.data.event));
	}, [
		linkedId,
		linkedStart,
		loading,
		upcomingOccurrences,
		selectOccurrence,
		openEvent,
		wg.shareCode,
		identity.memberId,
	]);

	const rows = {
		wgBaseHref: `/wg/${encodeURIComponent(wg.shareCode)}`,
		eventsById,
		checkOff: () => null,
		onSelect: (occurrence: EventOccurrence, tapped: HTMLElement | null) => {
			setPicture(tapped);
			rowRef.current = document.activeElement;
			selectOccurrence(occurrence);
		},
	};
	const row = (entry: CalendarEntry) => (
		<li key={entry.key}>
			<CalendarEntryRow entry={entry} todayStart={today} {...rows} />
		</li>
	);
	const upcoming = calendarEntries(upcomingOccurrences, []);
	/** Every event once, on the day it begins; of a repeating one only the next date, like a chore. */
	const nextOnly = calendarEntries(
		[...new Map(upcomingOccurrences.toReversed().map((entry) => [entry.eventId, entry])).values()],
		[],
	);
	const byDay = new Map<string, ReactNode[]>(
		groupByDay(nextOnly, today).map(({ date, entries }) => [
			todayInputValue(date),
			entries.map(row),
		]),
	);
	/** The days of the calendar with all that is on them: a visit is on every day it lasts. */
	const onDay = new Map<string, ReactNode[]>();
	for (const key of dayKeys) {
		const entries = entriesOfDay(upcoming, new Date(`${key}T00:00`));
		if (entries.length > 0) onDay.set(key, entries.map(row));
	}

	return {
		byDay,
		onDay,
		notice: byDay.size > 0 && <TimeZoneNotice />,
		days: new Set(onDay.keys()),
		loadError: calendar.loadError,
		loading: calendar.loading,
		reload: calendar.reload,
		create: (dayKey: string | null) => {
			setCreateDay(dayKey ? new Date(`${dayKey}T00:00`) : today);
			calendar.openCreate();
		},
		sheets: (
			<>
				<EventCreateModal
					open={calendar.createOpen}
					onClose={() => calendar.setCreateOpen(false)}
					onSubmit={calendar.createEvent}
					defaultDate={createDay}
				/>
				<EventSheet
					event={editing}
					occurrence={calendar.editingOccurrence}
					picture={picture}
					// Mirrors the API rule: the creator or an admin of the flat.
					canEdit={editing === null || isAdmin || editing.createdByMemberId === identity.memberId}
					missing={calendar.editingMissing}
					actionError={calendar.actionError}
					// A deleted event has no row to go back to.
					finalFocus={() =>
						rowRef.current?.isConnected === false
							? (document.getElementById(CHORES_HEADING_ID) ?? true)
							: true
					}
					onClose={() => calendar.setEditing(null)}
					onUpdate={calendar.updateEvent}
					onDelete={calendar.deleteEvent}
					onUpdateOccurrence={calendar.updateOccurrence}
					onDeleteOccurrence={calendar.deleteOccurrence}
				/>
			</>
		),
	};
}
