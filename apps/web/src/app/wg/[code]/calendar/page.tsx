'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@/components/ui/icons';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { useWg } from '@/components/wg/WgContextProvider';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { useTodayInputValue } from '@/core/hooks/use-today-input-value';
import { apiFetch } from '@/core/infra/api-client';
import { todayInputValue } from '@/core/utils/local-date';
import { expectedDays } from '@/features/chores/chore-week';
import { ChoreCompleteDialog } from '@/features/chores/components/ChoreCompleteDialog';
import type { Chore } from '@/features/chores/components/chore-types';
import type { ChoreOccurrence } from '@/features/events/calendar-grid';
import type { CreateEventPayload, UpdateEventPayload } from '@/features/events/calendar-page-model';
import { CalendarDay } from '@/features/events/components/CalendarDay';
import { CalendarRowsSkeleton } from '@/features/events/components/CalendarEntryRow';
import { CalendarHeader } from '@/features/events/components/CalendarHeader';
import { CalendarMonth } from '@/features/events/components/CalendarMonth';
import { CalendarSubscriptionSection } from '@/features/events/components/CalendarSubscriptionSection';
import { calendarEntries, entriesOfDay } from '@/features/events/components/calendar-entries';
import { EventCreateModal } from '@/features/events/components/EventCreateModal';
import { EventSheet } from '@/features/events/components/EventSheet';
import { TimeZoneNotice } from '@/features/events/components/TimeZoneNotice';
import { isSameDay } from '@/features/events/event-display';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { useCalendarPage } from '@/features/events/hooks/use-calendar-page';
import { haptic } from '@/shared/lib/haptics';
import { usePageMemory } from '@/shared/lib/use-page-memory';
import { AwayOnDay } from './AwayOnDay';
import { useOwnChoreCompletion } from './use-own-chore-completion';

const firstOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export default function CalendarPage() {
	const t = useTranslations('events');
	const tCommon = useTranslations('common');
	const { wg, identity, isAdmin } = useWg();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const todayValue = useTodayInputValue();
	const today = useMemo(() => new Date(`${todayValue}T00:00`), [todayValue]);
	// Whoever opens a chore from a day and comes back finds the same day.
	const [month, setMonth] = usePageMemory('calendarMonth', firstOfMonth(new Date()));
	const [pickedDay, setPickedDay] = usePageMemory<Date | null>('calendarDay', null);
	// The tapped photo grows into the hero of the event's sheet.
	const [picture, setPicture] = useState<HTMLElement | null>(null);
	const rowRef = useRef<Element | null>(null);
	const headingRef = useRef<HTMLHeadingElement>(null);
	const calendar = useCalendarPage(month);
	const chores = useOwnChoreCompletion(() => void calendar.reload());
	const highlightEventId = useSearchParams().get('highlight');
	const { loading, loadError, actionError, editingOccurrence, editing } = calendar;
	// Mirrors the API rule (creator or WG admin) so others are not offered buttons that end in a 403.
	const canEditEvent =
		editing === null || isAdmin || editing.createdByMemberId === identity.memberId;

	function showDay(day: Date): void {
		// The same month keeps its object: the grid slides only when the month really changes.
		if (firstOfMonth(day).getTime() !== month.getTime()) setMonth(firstOfMonth(day));
		// Without its time: events from earlier that day would seem to have begun on a day before.
		setPickedDay(new Date(day.getFullYear(), day.getMonth(), day.getDate()));
	}

	// A push link leads to the day of its event. An event beyond the loaded window has no day to
	// show yet: it opens directly instead of landing on an unrelated page.
	const openedLinkedEventRef = useRef<string | null>(null);
	const { upcomingOccurrences, openEvent } = calendar;
	// biome-ignore lint/correctness/useExhaustiveDependencies: showDay only sets state
	useEffect(() => {
		if (!highlightEventId || loading || openedLinkedEventRef.current === highlightEventId) return;
		// Back on the page: the link has done its work.
		if (window.history.state?.calendarDay !== undefined) return;
		openedLinkedEventRef.current = highlightEventId;
		const linked = upcomingOccurrences.find(({ eventId }) => eventId === highlightEventId);
		if (linked) {
			const start = eventDateForDisplay(linked.startsAt, linked.allDay);
			if (start < today) showDay(today);
			else showDay(start);
			return;
		}
		void apiFetch<{ event: Parameters<typeof openEvent>[0] }>(
			`/api/wg/${encodedShareCode}/events/${encodeURIComponent(highlightEventId)}`,
			{ memberId: identity.memberId },
		).then((res) => {
			if (res.ok) openEvent(res.data.event);
			// A failed lookup that may succeed later is retried on the next refresh.
			else if (res.status !== 404 && res.status !== 403) openedLinkedEventRef.current = null;
		});
	}, [
		highlightEventId,
		loading,
		upcomingOccurrences,
		openEvent,
		encodedShareCode,
		identity.memberId,
		today,
	]);

	function changeMonth(next: Date): void {
		haptic('light');
		setMonth(next);
		setPickedDay(null);
	}

	async function createEvent(payload: CreateEventPayload): Promise<void> {
		await calendar.createEvent(payload);
		showDay(eventDateForDisplay(payload.startsAt, payload.allDay));
		// The page got shorter: back to where the month is named.
		requestAnimationFrame(() => {
			document.getElementById('calendar-month-heading')?.scrollIntoView({ block: 'nearest' });
		});
	}

	/** An event moved to another day takes the calendar along; any other change leaves it alone. */
	function followMove(from: Date, { startsAt, allDay }: UpdateEventPayload): void {
		const start = eventDateForDisplay(startsAt, allDay);
		if (!isSameDay(from, start)) showDay(start);
	}

	const isThisMonth = month.getTime() === firstOfMonth(today).getTime();
	const shownDay = pickedDay ?? (isThisMonth ? today : null);
	// The list the calendar has already loaded, with the rhythm of each chore.
	const { data: plan } = useCachedFetch<{ chores: Chore[] }>(`/api/wg/${encodedShareCode}/chores`, {
		memberId: identity.memberId,
	});
	/** What the rhythm of each chore brings after its next round, by day, up to the end of the grid. */
	const expected = useMemo(() => {
		const lastKey = todayInputValue(new Date(month.getFullYear(), month.getMonth() + 1, 14));
		const byDay = new Map<string, string[]>();
		for (const chore of plan?.chores ?? []) {
			for (const key of expectedDays(chore, lastKey, wg.timeZone)) {
				byDay.set(key, [...(byDay.get(key) ?? []), chore.title]);
			}
		}
		return byDay;
	}, [plan, month, wg.timeZone]);
	const isMine = (chore: ChoreOccurrence) => chore.assignedMemberId === identity.memberId;
	/** The own chores first. */
	const open = (occurrences: readonly ChoreOccurrence[]) =>
		occurrences
			.filter((chore) => !chores.isDone(chore))
			.sort((a, b) => Number(isMine(b)) - Number(isMine(a)));
	const monthEntries = calendarEntries(
		calendar.monthOccurrences,
		open(calendar.monthChoreOccurrences),
	);
	const rows = {
		wgBaseHref: `/wg/${encodedShareCode}`,
		eventsById: calendar.eventsById,
		today,
		checkOff: chores.checkOff,
		onSelect: (occurrence: EventOccurrence, tapped: HTMLElement | null) => {
			setPicture(tapped);
			rowRef.current = document.activeElement;
			calendar.selectOccurrence(occurrence);
		},
	};
	const backToToday = !isThisMonth && (
		<Button
			variant="secondary"
			className="shrink-0"
			onClick={() => changeMonth(firstOfMonth(today))}
		>
			{t('page.today')}
		</Button>
	);

	return (
		<div
			data-household-content
			className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-6 px-[min(1.25rem,5vw)] pt-1 pb-3"
		>
			{/* The tab above already names the page; title and count stay for screen readers. */}
			<header className="sr-only">
				<h1 ref={headingRef} tabIndex={-1}>
					{t('page.title')}
				</h1>
				<p>{loading ? tCommon('loading') : t('page.count', { count: calendar.eventCount })}</p>
			</header>

			{actionError && (
				<Alert variant="destructive">
					<AlertDescription>{actionError}</AlertDescription>
				</Alert>
			)}
			{loadError && (
				<LoadErrorBanner
					message={loadError}
					onRetry={() => void calendar.reload()}
					busy={loading}
					retryLabel={t('page.reload')}
				/>
			)}

			<CalendarHeader month={month} today={today} onMonthChange={changeMonth} />
			<TimeZoneNotice />

			<div className="flex min-w-0 flex-col gap-6">
				<CalendarMonth
					month={month}
					today={today}
					occurrences={calendar.monthOccurrences}
					choreOccurrences={open(calendar.monthChoreOccurrences)}
					expected={expected}
					selectedDay={shownDay}
					onStep={(months) =>
						changeMonth(new Date(month.getFullYear(), month.getMonth() + months, 1))
					}
					onSelectDay={(day) => {
						haptic('light');
						showDay(day);
					}}
					loading={loading}
				/>
				{loading ? (
					<CalendarRowsSkeleton label={t('page.loading')} />
				) : shownDay ? (
					<CalendarDay
						day={shownDay}
						entries={entriesOfDay(monthEntries, shownDay)}
						expected={expected.get(todayInputValue(shownDay)) ?? []}
						failed={Boolean(loadError)}
						highlightEventId={highlightEventId}
						action={backToToday}
						{...rows}
					>
						<AwayOnDay day={shownDay} />
					</CalendarDay>
				) : (
					backToToday
				)}
			</div>

			<CalendarSubscriptionSection encodedShareCode={encodedShareCode} />

			<EventCreateModal
				open={calendar.createOpen}
				onClose={() => calendar.setCreateOpen(false)}
				onSubmit={createEvent}
				defaultDate={pickedDay ?? new Date(Math.max(month.getTime(), today.getTime()))}
			/>
			<EventSheet
				event={editing}
				occurrence={editingOccurrence}
				picture={picture}
				canEdit={canEditEvent}
				missing={calendar.editingMissing}
				actionError={actionError}
				// A deleted or moved event leaves no row to return to.
				finalFocus={() => rowRef.current?.isConnected || (headingRef.current ?? true)}
				onClose={() => calendar.setEditing(null)}
				onUpdate={async (id, payload) => {
					await calendar.updateEvent(id, payload);
					// A series carries its first date, which may be years back.
					if (!editing || editing.recurrence) return;
					followMove(eventDateForDisplay(editing.startsAt, editing.allDay), payload);
				}}
				onDelete={calendar.deleteEvent}
				onUpdateOccurrence={async (id, startsAt, payload) => {
					await calendar.updateOccurrence(id, startsAt, payload);
					followMove(eventDateForDisplay(startsAt, Boolean(editing?.allDay)), payload);
				}}
				onDeleteOccurrence={calendar.deleteOccurrence}
			/>
			<ChoreCompleteDialog
				open={chores.asking !== null}
				title={chores.asking?.title ?? ''}
				busy={chores.busy}
				error={chores.error}
				onCancel={chores.cancel}
				onConfirm={() => {
					if (chores.asking) void chores.confirm(chores.asking);
				}}
			/>
			<ThumbAction>
				<Button
					type="button"
					onClick={() => {
						haptic('light');
						calendar.openCreate();
					}}
					className="min-h-11 w-full"
				>
					<PlusIcon data-icon="inline-start" aria-hidden />
					{t('page.add')}
				</Button>
			</ThumbAction>
		</div>
	);
}
