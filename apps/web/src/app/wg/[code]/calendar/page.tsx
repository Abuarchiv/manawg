'use client';

import { Plus } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { SubNav } from '@/components/wg/SubNav';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { useWg } from '@/components/wg/WgContextProvider';
import { useTodayInputValue } from '@/core/hooks/use-today-input-value';
import { apiFetch } from '@/core/infra/api-client';
import { ChoreCompleteDialog } from '@/features/chores/components/ChoreCompleteDialog';
import type { ChoreOccurrence } from '@/features/events/calendar-grid';
import type { CreateEventPayload } from '@/features/events/calendar-page-model';
import { CalendarAgenda, CalendarDay } from '@/features/events/components/CalendarAgenda';
import { CalendarRowsSkeleton } from '@/features/events/components/CalendarEntryRow';
import { CalendarHeader, type CalendarView } from '@/features/events/components/CalendarHeader';
import { CalendarMonth } from '@/features/events/components/CalendarMonth';
import { CalendarSubscriptionSection } from '@/features/events/components/CalendarSubscriptionSection';
import {
	calendarEntries,
	entriesOfDay,
	entriesOfMonth,
	posterOccurrence,
} from '@/features/events/components/calendar-entries';
import { EventCreateModal } from '@/features/events/components/EventCreateModal';
import { EventSheet } from '@/features/events/components/EventSheet';
import { NextEventPoster } from '@/features/events/components/NextEventPoster';
import { TimeZoneNotice } from '@/features/events/components/TimeZoneNotice';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { useCalendarPage } from '@/features/events/hooks/use-calendar-page';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { haptic } from '@/shared/lib/haptics';
import { useOwnChoreCompletion } from './use-own-chore-completion';

const firstOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export default function CalendarPage() {
	const t = useTranslations('events');
	const tCommon = useTranslations('common');
	const locale = useLocale() as Locale;
	const { wg, identity, isAdmin } = useWg();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const todayValue = useTodayInputValue();
	const today = useMemo(() => new Date(`${todayValue}T00:00`), [todayValue]);
	const [month, setMonth] = useState<Date>(() => firstOfMonth(new Date()));
	const [pickedDay, setPickedDay] = useState<Date | null>(null);
	const [view, setView] = useState<CalendarView>('agenda');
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
		setMonth((current) =>
			firstOfMonth(day).getTime() === current.getTime() ? current : firstOfMonth(day),
		);
		setPickedDay(day);
		setView('month');
	}

	// A push link leads to the day of its event. An event beyond the loaded window has no day to
	// show yet: it opens directly instead of landing on an unrelated page.
	const openedLinkedEventRef = useRef<string | null>(null);
	const { upcomingOccurrences, openEvent } = calendar;
	// biome-ignore lint/correctness/useExhaustiveDependencies: showDay only sets state
	useEffect(() => {
		if (!highlightEventId || loading || openedLinkedEventRef.current === highlightEventId) return;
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

	const isThisMonth = month.getTime() === firstOfMonth(today).getTime();
	const shownDay = view === 'month' ? (pickedDay ?? (isThisMonth ? today : null)) : null;
	const open = (occurrences: readonly ChoreOccurrence[]) =>
		occurrences.filter((chore) => !chores.isDone(chore));
	const monthEntries = calendarEntries(
		calendar.monthOccurrences,
		open(calendar.monthChoreOccurrences),
	);
	const range = isThisMonth
		? calendarEntries(calendar.upcomingOccurrences, open(calendar.upcomingChoreOccurrences))
		: entriesOfMonth(monthEntries, month);
	// Below the grid and for a month that is over there is no next event.
	const next =
		view === 'agenda' && month >= firstOfMonth(today)
			? posterOccurrence(range, calendar.eventsById, today, new Date().toISOString())
			: undefined;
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
	const backToToday = view === 'month' && !isThisMonth && (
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
			className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-5 px-4 py-3"
		>
			<SubNav />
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

			<CalendarHeader
				month={month}
				today={today}
				view={view}
				onMonthChange={changeMonth}
				onViewChange={(next) => {
					haptic('light');
					setView(next);
				}}
			/>
			<TimeZoneNotice />

			<div
				key={view}
				className="flex min-w-0 flex-col gap-6 motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0 motion-safe:zoom-in-95"
			>
				{view === 'month' && (
					<CalendarMonth
						month={month}
						today={today}
						occurrences={calendar.monthOccurrences}
						choreOccurrences={open(calendar.monthChoreOccurrences)}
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
				)}
				{loading ? (
					<>
						{view === 'agenda' && <Skeleton className="h-72 w-full rounded-2xl" />}
						<CalendarRowsSkeleton label={t('page.loading')} />
					</>
				) : shownDay ? (
					<CalendarDay
						day={shownDay}
						entries={entriesOfDay(monthEntries, shownDay)}
						failed={Boolean(loadError)}
						highlightEventId={highlightEventId}
						action={backToToday}
						{...rows}
					/>
				) : view === 'agenda' && range.length === 0 && !loadError ? (
					<Empty className="py-2">
						<EmptyMedia>
							<ThingPhoto thing="gift" box={180} />
						</EmptyMedia>
						<EmptyHeader>
							<EmptyTitle>{t('agenda.emptyTitle')}</EmptyTitle>
							<EmptyDescription>{t('agenda.emptyBody')}</EmptyDescription>
						</EmptyHeader>
						<EmptyContent>
							<Button size="lg" onClick={calendar.openCreate}>
								{t('page.add')}
							</Button>
						</EmptyContent>
					</Empty>
				) : (
					!(loadError && range.length === 0) && (
						<CalendarAgenda
							heading={
								isThisMonth
									? t('page.next30Days')
									: t('page.inMonth', {
											month: dateTimeFormat(locale, { month: 'long' }).format(month),
										})
							}
							headingHidden={view === 'agenda' && !(isThisMonth && next)}
							entries={range}
							from={isThisMonth ? today : month}
							foldRoutines={!isThisMonth}
							posterDay={next && eventDateForDisplay(next.startsAt, next.allDay)}
							poster={
								next && (
									<NextEventPoster
										occurrence={next}
										event={calendar.eventsById.get(next.eventId)}
										today={today}
										onSelect={rows.onSelect}
									/>
								)
							}
							action={backToToday}
							{...rows}
						/>
					)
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
				actionError={actionError}
				// A deleted or moved event leaves no row to return to.
				finalFocus={() => rowRef.current?.isConnected || (headingRef.current ?? true)}
				onClose={() => calendar.setEditing(null)}
				onUpdate={calendar.updateEvent}
				onDelete={calendar.deleteEvent}
				onUpdateOccurrence={calendar.updateOccurrence}
				onDeleteOccurrence={calendar.deleteOccurrence}
			/>
			<ChoreCompleteDialog
				open={chores.asking !== null}
				title={chores.asking?.title ?? ''}
				action="catchUp"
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
					<Plus data-icon="inline-start" aria-hidden />
					{t('page.add')}
				</Button>
			</ThumbAction>
		</div>
	);
}
