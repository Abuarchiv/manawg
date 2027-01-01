import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { dayKeyOf, toDayKey } from '@/core/utils/flat-day';
import { todayInputValue } from '@/core/utils/local-date';
import type { AbsenceInput } from '@/features/chores/absence';
import { dueDayKey } from '@/features/chores/chore-due-date';
import { getMonthBounds } from '@/features/events/events';
import { AwayOnDay } from '~/components/away-row';
import { nameOnChore, QuietChoreRow } from '~/components/chore-row';
import { DayList } from '~/components/day-list';
import { EventRow } from '~/components/event-row';
import { Glyph } from '~/components/glyph';
import { MonthPicker } from '~/components/month-picker';
import { LoadError, Section } from '~/components/screen';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { TimeZoneNotice } from '~/components/time-zone-notice';
import { Button, Row, RowWords, Typography } from '~/components/ui';
import { dayTitle } from '~/components/week-strip';
import { API_URL } from '~/lib/config';
import { laterDay, opening } from '~/lib/day-label';
import { datesBetween, datesByDay, datesOn, type EventDate } from '~/lib/event-dates';
import { useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { usePeople } from '~/lib/people';
import { useAbsences, useChores, useEvents } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';
import { useRefresh } from '~/lib/use-refresh';
import { useNow, useToday } from '~/lib/use-today';

/** The month with its events and the chores that fall due: all that is still to come, or one day. */
export default function Calendar() {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const flat = useFlat();
	const { find } = usePeople();
	const today = dayKeyOf(new Date(useToday()), flat.timeZone);
	const [month, setMonth] = useState(today.slice(0, 7));
	const [picked, setPicked] = useState<string | null>(null);
	const { start, end } = getMonthBounds(new Date(`${month}-01T00:00`));
	const events = useEvents(start.toISOString(), end.toISOString());
	const { refreshing, onRefresh } = useRefresh([events]);
	const plan = useChores().data?.chores ?? [];
	const absences = (useAbsences().data?.absences ?? []).map((absence) => ({
		absence,
		first: toDayKey(absence.startDate, flat.timeZone),
		last: toDayKey(absence.endDate, flat.timeZone),
	}));

	const dates = datesBetween(events.data?.events ?? [], start, end, flat.timeZone);
	const dueOn = (day: string) =>
		plan.filter(({ nextDueAt }) => dueDayKey(nextDueAt, flat.timeZone) === day);
	const first = `${month}-01`;
	const from = first > today || !today.startsWith(month) ? first : today;
	const byDay = datesByDay(dates, from);
	// The flat can be a day ahead of the device, and what is on there today is still to come.
	const device = todayInputValue(new Date(useNow()));
	const since = from === today && device < today ? device : from;
	/** In the list everybody stands once: on the day they leave, or on top when they are gone already. */
	const leaving = absences
		.filter(({ last }) => last >= from)
		.map(({ absence, first }) => ({ absence, day: laterDay(first, from) }));
	const days = [
		...new Set([
			...leaving.map(({ day }) => day),
			...[...byDay.keys()].filter((day) => day >= since),
			...plan
				.map(({ nextDueAt }) => dueDayKey(nextDueAt, flat.timeZone))
				.filter((day) => day >= from),
		]),
	]
		.filter((day) => day.startsWith(month))
		.sort();
	// A month turned to shows what is known of it at once; only its answer can say that it is empty.
	const known = events.data !== undefined && !events.isPlaceholderData;

	const rowsOf = (day: string, here: readonly EventDate[], away: { absence: AbsenceInput }[]) => (
		<View>
			{away.map(({ absence }) => (
				<AwayOnDay key={absence.id} absence={absence} />
			))}
			{here.map((date) => (
				<EventRow key={`${date.eventId}-${date.startsAt}`} date={date} day={day} />
			))}
			{dueOn(day).map((chore) => {
				const person = find(chore.assignedMemberId);
				return (
					<QuietChoreRow
						key={chore.id}
						chore={chore}
						person={person?.name ?? null}
						detail={!person ? t('chores.row.free') : nameOnChore(chore, person, flat.memberId, t)}
					/>
				);
			})}
		</View>
	);
	const onPicked = picked ? datesOn(dates, picked) : [];
	const awayPicked = picked
		? absences.filter(({ first, last }) => first <= picked && picked <= last)
		: [];
	const empty = picked
		? onPicked.length + dueOn(picked).length + awayPicked.length === 0
		: days.length === 0;
	const list = empty ? (
		known ? (
			<Typography color="mutedForeground">{t('events.month.noEvents')}</Typography>
		) : null
	) : picked ? (
		rowsOf(picked, onPicked, awayPicked)
	) : (
		<DayList
			days={days.map((day) => ({
				key: day,
				rows: rowsOf(
					day,
					byDay.get(day) ?? [],
					leaving.filter((entry) => entry.day === day),
				),
			}))}
		/>
	);

	return (
		<Sheet
			title={t('events.page.title')}
			close={t('shell.ui.close')}
			footer={
				<Button
					size="large"
					label={t('events.page.add')}
					onPress={() => {
						const day = picked ?? from;
						router.navigate({ pathname: '/new-event', params: day > today ? { day } : {} });
					}}
				/>
			}
		>
			<ScrollView contentContainerStyle={SHEET_BODY}>
				<MonthPicker
					value={picked ?? ''}
					onChange={(day) => setPicked(day === picked ? null : day)}
					markOf={(day) => ({ events: datesOn(dates, day).length, chores: dueOn(day).length })}
					onMonth={(next) => {
						setPicked(null);
						setMonth(next);
					}}
				/>
				{events.error && !known ? (
					<LoadError
						lead={{ key: 'events.load.events' }}
						error={events.error}
						busy={refreshing}
						onRetry={() => void onRefresh()}
					/>
				) : known ? null : (
					<ActivityIndicator color={colors.mutedForeground} />
				)}
				{picked ? (
					<Section
						title={opening(dayTitle(picked))}
						action={t('chores.page.showAll')}
						onAction={() => setPicked(null)}
					>
						{list}
					</Section>
				) : (
					list
				)}
				<TimeZoneNotice />
				<Row onPress={() => openLink(`${API_URL}/wg/${encodeURIComponent(flat.code)}/calendar`)}>
					<RowWords
						title={t('events.subscription.summary')}
						detail={t('events.subscription.intro')}
						detailLines={8}
					/>
					<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
				</Row>
			</ScrollView>
		</Sheet>
	);
}
