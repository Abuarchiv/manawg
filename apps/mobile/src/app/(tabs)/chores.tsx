import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { dayKeyOf } from '@/core/utils/flat-day';
import { weekStartOf } from '@/core/utils/week-start';
import { dueAtForDay, dueDayKey } from '@/features/chores/chore-due-date';
import {
	calendarDayDistance,
	getChoreStatus,
	groupChoresForPlan,
} from '@/features/chores/chore-status';
import { type PlanDay, planWeeks } from '@/features/chores/chore-week';
import { capitalised } from '@/features/chores/components/chore-cadence';
import type { Chore } from '@/features/chores/components/chore-types';
import { STARTER_CHORES } from '@/features/chores/components/constants';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { choreThing } from '@/shared/things';
import { AwayRow } from '~/components/away-row';
import { ChatMenu, type ChatMenuContent } from '~/components/chat-menu';
import { ChoreRow, QuietChoreRow } from '~/components/chore-row';
import { DayList } from '~/components/day-list';
import { EventRow } from '~/components/event-row';
import { Glyph } from '~/components/glyph';
import { QuietCard } from '~/components/lead';
import { Moving } from '~/components/motion';
import { Screen, Section } from '~/components/screen';
import { Fold } from '~/components/section-head';
import { ChoresSkeleton } from '~/components/skeleton';
import { ThingTile } from '~/components/thing';
import { Button, MemberAvatar, Row, RowWords, Typography } from '~/components/ui';
import { dayTitle, WeekStrip } from '~/components/week-strip';
import { cadenceText } from '~/lib/chore-text';
import { opening, shortRange } from '~/lib/day-label';
import { datesByDay, datesOn, type EventDate } from '~/lib/event-dates';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useAbsences, useChores, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE, useColors } from '~/lib/theme';
import { useCompleteChore } from '~/lib/use-complete-chore';
import { useToday } from '~/lib/use-today';
import { useUpcomingEvents } from '~/lib/use-upcoming-events';

/** "Next" covers this many days; what is planned for later is one tap away. */
const NEAR_DAYS = 7;
/** So few later chores stay in sight. */
const FEW_LATER = 2;
/** The most usual chores of an empty plan; the others are one tap away. */
const FIRST_ROWS = 5;

const monthName = dateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });

export default function Chores() {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const chores = useChores();
	const members = useMembers();
	const absences = useAbsences();
	const completion = useCompleteChore();
	const { query: events, dates } = useUpcomingEvents();
	const [adding, setAdding] = useState(false);
	const [day, setDay] = useState<string | null>(null);
	/** The week strip shows the next week. */
	const [turned, setTurned] = useState(false);
	const today = useToday();
	const all = chores.data?.chores ?? [];
	const [thisWeek = [], nextWeek = []] = planWeeks(
		all,
		chores.data?.weekCompletions,
		flat.timeZone,
		today,
		weekStartOf(flat),
	);
	const week = turned ? nextWeek : thisWeek;
	const picked = week.find(({ key }) => key === day);
	const todayKey = dayKeyOf(new Date(today), flat.timeZone);
	const byDay = datesByDay(dates, todayKey);
	/** The days on the strip with all that is on them: a visit is on every day it lasts. */
	const onDay = new Map(
		week.flatMap(({ key }) => {
			const here = datesOn(dates, key);
			return here.length > 0 ? [[key, here] as const] : [];
		}),
	);
	const forDay = picked && picked.key >= todayKey ? picked.key : undefined;
	const add: ChatMenuContent = {
		title: t('shell.create.label'),
		actions: [
			{
				icon: 'check',
				label: t('shell.create.chore'),
				onPress: () =>
					router.navigate({ pathname: '/new-chore', params: forDay ? { dueDay: forDay } : {} }),
			},
			{
				icon: 'calendar',
				label: t('shell.create.event'),
				onPress: () =>
					router.navigate({ pathname: '/new-event', params: forDay ? { day: forDay } : {} }),
			},
			{
				icon: 'away',
				label: t('chores.absence.add'),
				onPress: () =>
					router.navigate({ pathname: '/new-absence', params: forDay ? { day: forDay } : {} }),
			},
		],
	};

	return (
		<Screen
			title={t('shell.nav.plan')}
			main={{ label: t('shell.create.label'), onPress: () => setAdding(true) }}
			queries={[
				chores,
				members,
				absences,
				// Comes with the page, which also stands without it once it fails.
				{
					data: null,
					isPending: events.isPending && events.failureCount === 0,
					error: null,
					refetch: events.refetch,
				},
			]}
			loadError={{ key: 'chores.load.plan' }}
			skeleton={<ChoresSkeleton />}
		>
			{() => (
				<>
					{all.length + byDay.size === 0 ? (
						<>
							<EmptyPlan />
							{absences.data?.absences.length ? <AwayRow /> : null}
						</>
					) : (
						<>
							<WeekStrip
								days={week}
								selected={day}
								onSelect={(key) => setDay(key === day ? null : key)}
								turned={turned}
								onTurn={(next) => {
									setDay(null);
									setTurned(next);
								}}
								onMonth={() => router.navigate('/calendar')}
								eventDays={new Set(onDay.keys())}
							/>
							<LayoutAnimationConfig skipEntering>
								{picked ? (
									<PickedDay
										day={picked}
										events={onDay}
										completion={completion}
										onShowAll={() => setDay(null)}
									/>
								) : turned ? (
									<PickedWeek
										week={week}
										events={onDay}
										completion={completion}
										onShowAll={() => setTurned(false)}
									/>
								) : (
									<Plan
										chores={all}
										events={byDay}
										done={thisWeek.find(({ key }) => key === todayKey)?.done ?? []}
										today={today}
										completion={completion}
									/>
								)}
							</LayoutAnimationConfig>
							<View>
								<AwayRow />
								<MonthDone counts={chores.data?.monthCompletions ?? {}} />
							</View>
						</>
					)}
					<ChatMenu
						content={adding ? add : null}
						people={[]}
						viewerId=""
						onClose={() => setAdding(false)}
					/>
				</>
			)}
		</Screen>
	);
}

type Completion = ReturnType<typeof useCompleteChore>;
type Events = ReadonlyMap<string, EventDate[]>;

function EventRows({ events, day }: { events: Events; day: string }) {
	return events.get(day)?.map((date) => (
		<Moving key={`${date.eventId}-${date.startsAt}`}>
			<EventRow date={date} day={day} />
		</Moving>
	));
}

/** The rows of a list of chores; `lead` is the one that stands out as a strip. */
function Rows({
	chores,
	completion: { complete, doneIds },
	lead,
	dated = false,
}: {
	chores: Chore[];
	completion: Completion;
	lead?: Chore | undefined;
	dated?: boolean;
}) {
	return (
		<View>
			{chores.map((chore) => (
				<Moving key={chore.id}>
					<ChoreRow
						chore={chore}
						done={doneIds.has(chore.id)}
						lead={chore === lead}
						dated={dated}
						onComplete={() => void complete(chore)}
					/>
				</Moving>
			))}
		</View>
	);
}

/** Chores as they were done on a day, by whom. */
function DoneRows({ chores, completion }: { chores: Chore[]; completion: Completion }) {
	const t = useT();
	const isMine = useDoneByMe();
	return chores
		.filter(({ id }) => !completion.doneIds.has(id))
		.map((chore) => {
			const name = chore.lastCompletedByName;
			return (
				<Moving key={`done-${chore.id}`}>
					<QuietChoreRow
						done
						chore={chore}
						person={name}
						detail={
							isMine(chore)
								? t('chores.row.doneByYou')
								: name
									? t('chores.row.doneBy', { name })
									: t('chores.row.done')
						}
					/>
				</Moving>
			);
		});
}

function useDoneByMe() {
	const flat = useFlat();
	const { find } = usePeople();
	const own = find(flat.memberId)?.name;
	return (chore: Chore) => own !== undefined && chore.lastCompletedByName === own;
}

/** Everything on one day of the week: what is due, what was done and what the rhythm will bring. */
function DayRows({
	day: { key, due, done, expected },
	events,
	completion,
	dated = false,
}: {
	day: PlanDay<Chore>;
	events: Events;
	completion: Completion;
	dated?: boolean;
}) {
	const t = useT();
	return (
		<View>
			<Rows completion={completion} chores={due} dated={dated} />
			<EventRows events={events} day={key} />
			<DoneRows completion={completion} chores={done} />
			{expected.map((chore) => (
				<Moving key={`expected-${chore.id}`}>
					<QuietChoreRow
						chore={chore}
						detail={t('chores.row.expected', { cadence: cadenceText(chore, t) })}
					/>
				</Moving>
			))}
		</View>
	);
}

/** Today, what is still open and what comes next, the days of the coming ones on the left. */
function Plan({
	chores,
	events,
	done,
	today,
	completion,
}: {
	chores: Chore[];
	/** Every event once, on the day it begins. */
	events: Events;
	/** What was done today. */
	done: Chore[];
	/** A moment of today, see `useToday`. */
	today: number;
	completion: Completion;
}) {
	const t = useT();
	const flat = useFlat();
	const doneByMe = useDoneByMe();
	const groups = groupChoresForPlan(chores, flat.memberId, flat.timeZone, today);
	const group = (key: 'today' | 'overdue' | 'next') =>
		groups.find((entry) => entry.key === key)?.chores ?? [];
	const mine = (chore: Chore) => chore.assignedMemberId === flat.memberId;
	const first = groups.flatMap((entry) => entry.chores).find(mine);
	const live =
		first &&
		!['planned', 'unknown'].includes(getChoreStatus(first.nextDueAt, flat.timeZone, today).state);
	const lead = live ? first : undefined;
	// The own chore of another day leaves its group and stands right below today.
	const next = first && !live ? first : undefined;
	const dueToday = group('today');
	const overdue = group('overdue');
	const planned = group('next').filter((chore) => chore !== next);
	const todayKey = dayKeyOf(new Date(today), flat.timeZone);
	const eventsToday = events.get(todayKey)?.length ?? 0;
	const quiet = dueToday.length + done.length + eventsToday === 0;
	const nothingForMe = (!first || next) && !done.some(doneByMe);
	const days = [
		...new Set([
			...planned.map(({ nextDueAt }) => dueDayKey(nextDueAt, flat.timeZone)),
			...[...events.keys()].filter((key) => key !== todayKey),
		]),
	].sort((a, b) => (a || 'z').localeCompare(b || 'z'));
	const isLater = (key: string) =>
		key !== '' &&
		(calendarDayDistance(dueAtForDay(key, flat.timeZone) ?? '', today, flat.timeZone) ?? 0) >
			NEAR_DAYS;
	const near = days.filter((key) => !isLater(key));
	const later = days.filter(isLater);
	const plannedOn = (key: string) =>
		planned.filter(({ nextDueAt }) => dueDayKey(nextDueAt, flat.timeZone) === key);
	const laterCount = later.reduce(
		(sum, key) => sum + plannedOn(key).length + (events.get(key)?.length ?? 0),
		0,
	);
	const dayList = (keys: string[]) => (
		<DayList
			days={keys.map((key) => ({
				key,
				rows: (
					<>
						<Rows completion={completion} chores={plannedOn(key)} dated={key !== ''} />
						<EventRows events={events} day={key} />
					</>
				),
			}))}
		/>
	);
	return (
		<>
			{!quiet || (nothingForMe && !next) ? (
				<Moving>
					<Section title={t(quiet ? 'chores.page.nothingForMe' : 'chores.groups.today')}>
						{quiet ? (
							<Typography color="mutedForeground">{t('chores.page.noOwnChore')}</Typography>
						) : (
							<View>
								<Rows completion={completion} chores={dueToday} lead={lead} />
								<EventRows events={events} day={todayKey} />
								<DoneRows completion={completion} chores={done} />
							</View>
						)}
					</Section>
				</Moving>
			) : null}
			{next ? (
				<Moving>
					<Section title={t('chores.page.nextForMe')}>
						<Rows completion={completion} chores={[next]} />
					</Section>
				</Moving>
			) : null}
			{overdue.length > 0 ? (
				<Moving>
					<Section title={t('chores.groups.overdue')}>
						<Rows completion={completion} chores={overdue} lead={lead} />
					</Section>
				</Moving>
			) : null}
			{near.length > 0 ? (
				<Moving>
					<Section title={t('chores.groups.next')}>{dayList(near)}</Section>
				</Moving>
			) : null}
			{later.length > 0 ? (
				<Moving>
					<Fold
						title={t('chores.groups.later')}
						aside={t('common.more', { count: laterCount })}
						folds={laterCount > FEW_LATER}
					>
						{dayList(later)}
					</Fold>
				</Moving>
			) : null}
		</>
	);
}

const isFree = ({ key, due, done, expected }: PlanDay<Chore>, events: Events) =>
	due.length + done.length + expected.length === 0 && !events.has(key);

/** Only what is on the day picked in the week. */
function PickedDay({
	day,
	events,
	completion,
	onShowAll,
}: {
	day: PlanDay<Chore>;
	events: Events;
	completion: Completion;
	onShowAll: () => void;
}) {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const today = useToday();
	return (
		<Moving>
			<Section
				title={opening(dayTitle(day.key))}
				action={t('chores.page.showAll')}
				onAction={onShowAll}
			>
				{isFree(day, events) ? (
					<>
						<Typography color="mutedForeground">{t('chores.page.dayFree')}</Typography>
						{day.key >= dayKeyOf(new Date(today), flat.timeZone) ? (
							<Button
								variant="secondary"
								label={t('chores.page.addForDay')}
								onPress={() =>
									router.navigate({ pathname: '/new-chore', params: { dueDay: day.key } })
								}
								style={{ alignSelf: 'flex-start' }}
							/>
						) : null}
					</>
				) : (
					<DayRows day={day} events={events} completion={completion} />
				)}
			</Section>
		</Moving>
	);
}

/** Only what is on the days of the next week, once the strip was turned to it. */
function PickedWeek({
	week,
	events,
	completion,
	onShowAll,
}: {
	week: PlanDay<Chore>[];
	events: Events;
	completion: Completion;
	onShowAll: () => void;
}) {
	const t = useT();
	const noonOf = (day: PlanDay<Chore> | undefined) => `${day?.key}T12:00:00Z`;
	const filled = week.filter((day) => !isFree(day, events));
	return (
		<Moving>
			<Section
				title={shortRange(noonOf(week[0]), noonOf(week.at(-1)), 'UTC')}
				action={t('chores.page.showAll')}
				onAction={onShowAll}
			>
				{filled.length === 0 ? (
					<Typography color="mutedForeground">{t('chores.page.weekFree')}</Typography>
				) : (
					<DayList
						days={filled.map((day) => ({
							key: day.key,
							rows: <DayRows dated day={day} events={events} completion={completion} />,
						}))}
					/>
				)}
			</Section>
		</Moving>
	);
}

/** Nothing planned yet: the usual chores of a flat, one tap on a row starts the form with it. */
function EmptyPlan() {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const suggestion = ({ title, intervalDays, recurrenceType }: (typeof STARTER_CHORES)[number]) => {
		const name = t(title);
		const cadence = cadenceText({ intervalDays, recurrenceType }, t);
		return (
			<Row
				key={title.key}
				label={name}
				onPress={() =>
					router.navigate({
						pathname: '/new-chore',
						params: { title: name, intervalDays, recurrenceType },
					})
				}
			>
				<ThingTile thing={choreThing(name, locale)} size={FACE.row} />
				<RowWords title={name} detail={capitalised(cadence)} />
				<Glyph name="plus" size={20} color={colors.mutedForeground} />
			</Row>
		);
	};
	return (
		<>
			<QuietCard thing="gloves" title={t('chores.empty.title')} detail={t('chores.empty.body')} />
			<Section title={t('chores.empty.suggestions')}>
				<View>
					<Row onPress={() => router.navigate('/new-chore')}>
						<View style={{ width: FACE.row, alignItems: 'center' }}>
							<Glyph name="plus" size={24} color={colors.foreground} strokeWidth={2.2} />
						</View>
						<RowWords title={t('chores.empty.own')} />
					</Row>
					{STARTER_CHORES.slice(0, FIRST_ROWS).map(suggestion)}
				</View>
			</Section>
			<Fold title={t('chores.empty.more')} aside={String(STARTER_CHORES.length - FIRST_ROWS)}>
				<View>{STARTER_CHORES.slice(FIRST_ROWS).map(suggestion)}</View>
			</Fold>
			<Button
				variant="plain"
				label={t('events.page.month')}
				onPress={() => router.navigate('/calendar')}
				leading={<Glyph name="calendar" size={18} color={colors.foreground} />}
			/>
		</>
	);
}

/** Who did how much this month: a name and how many chores they did. */
function MonthDone({ counts }: { counts: Record<string, number> }) {
	const t = useT();
	const flat = useFlat();
	const { people } = usePeople();
	const month = dayKeyOf(new Date(useToday()), flat.timeZone);
	const active = people.filter((person) => person.active);
	const done = active.reduce((sum, person) => sum + (counts[person.id] ?? 0), 0);
	if (done === 0) return null;
	return (
		<Fold
			title={t('chores.fairness.title')}
			aside={`${t('chores.fairness.doneIn', { month: monthName.format(new Date(`${month}T12:00:00Z`)) })} · ${done}`}
		>
			<View>
				{active.map((person) => {
					const name = person.id === flat.memberId ? t('native.you') : person.name;
					const count = counts[person.id] ?? 0;
					const detail = t('native.monthDone', { count });
					return (
						<Row key={person.id}>
							<View
								accessible
								accessibilityLabel={`${name}, ${detail}`}
								style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
							>
								<MemberAvatar name={person.name} size={FACE.row} />
								<RowWords title={name} detail={detail} />
							</View>
						</Row>
					);
				})}
			</View>
		</Fold>
	);
}
