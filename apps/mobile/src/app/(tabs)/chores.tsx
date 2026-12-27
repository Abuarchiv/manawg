import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { dueDayKey } from '@/features/chores/chore-due-date';
import {
	calendarDayDistance,
	getChoreStatus,
	groupChoresForPlan,
} from '@/features/chores/chore-status';
import { capitalised } from '@/features/chores/components/chore-cadence';
import type { Chore } from '@/features/chores/components/chore-types';
import { STARTER_CHORES } from '@/features/chores/components/constants';
import { dateTimeFormat, shortWeekday } from '@/shared/i18n/intl';
import { choreThing } from '@/shared/things';
import { ChoreRow } from '~/components/chore-row';
import { Glyph } from '~/components/glyph';
import { QuietCard } from '~/components/lead';
import { Moving } from '~/components/motion';
import { Screen, Section } from '~/components/screen';
import { Fold } from '~/components/section-head';
import { ChoresSkeleton } from '~/components/skeleton';
import { ThingTile } from '~/components/thing';
import { MemberAvatar, Row, RowWords, Typography } from '~/components/ui';
import { choresOfDay, dayTitle, WeekStrip } from '~/components/week-strip';
import { cadenceText } from '~/lib/chore-text';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useChores, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE, useColors } from '~/lib/theme';
import { useCompleteChore } from '~/lib/use-complete-chore';

/** "Next" covers this many days; what is planned for later is one tap away. */
const NEAR_DAYS = 7;
/** So few later chores stay in sight. */
const FEW_LATER = 2;
/** The most usual chores of an empty plan; the others are one tap away. */
const FIRST_ROWS = 5;

const monthName = dateTimeFormat(locale, { month: 'long', timeZone: 'Europe/Berlin' });
const weekday = dateTimeFormat(locale, {
	weekday: 'short',
	timeZone: 'Europe/Berlin',
});

export default function Chores() {
	const t = useT();
	const router = useRouter();
	const chores = useChores();
	const members = useMembers();
	const completion = useCompleteChore();
	const [day, setDay] = useState<number | null>(null);
	const all = chores.data?.chores ?? [];

	return (
		<Screen
			title={t('shell.nav.plan')}
			main={{ label: t('chores.page.add'), onPress: () => router.push('/new-chore') }}
			queries={[chores, members]}
			loadError={{ key: 'chores.load.plan' }}
			skeleton={<ChoresSkeleton />}
		>
			{() =>
				all.length === 0 ? (
					<EmptyPlan />
				) : (
					<>
						<WeekStrip
							start="monday"
							chores={all}
							completions={chores.data?.weekCompletions}
							selected={day}
							onSelect={(offset) => setDay(offset === day ? null : offset)}
						/>
						<LayoutAnimationConfig skipEntering>
							{day === null ? (
								<Plan chores={all} completion={completion} />
							) : (
								<PickedDay
									chores={all}
									completion={completion}
									day={day}
									onShowAll={() => setDay(null)}
								/>
							)}
						</LayoutAnimationConfig>
						<MonthDone counts={chores.data?.monthCompletions ?? {}} />
					</>
				)
			}
		</Screen>
	);
}

type Completion = ReturnType<typeof useCompleteChore>;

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

/** Today, what is still open and what comes next, the days of the coming ones on the left. */
function Plan({ chores, completion }: { chores: Chore[]; completion: Completion }) {
	const t = useT();
	const flat = useFlat();
	const groups = groupChoresForPlan(chores, flat.memberId);
	const group = (key: 'today' | 'overdue' | 'next') =>
		groups.find((entry) => entry.key === key)?.chores ?? [];
	const mine = (chore: Chore) => chore.assignedMemberId === flat.memberId;
	const first = groups.flatMap((entry) => entry.chores).find(mine);
	const live = first && !['planned', 'unknown'].includes(getChoreStatus(first.nextDueAt).state);
	const lead = live ? first : undefined;
	// The own chore of another day leaves its group and stands right below today.
	const next = first && !live ? first : undefined;
	const dueToday = group('today');
	const overdue = group('overdue');
	const planned = group('next').filter((chore) => chore !== next);
	const quiet = dueToday.length === 0;
	const nothingForMe = !lead;
	const days = [...new Set(planned.map(({ nextDueAt }) => dueDayKey(nextDueAt)))].sort((a, b) =>
		(a || 'z').localeCompare(b || 'z'),
	);
	const isLater = (key: string) =>
		key !== '' && (calendarDayDistance(`${key}T12:00:00Z`, Date.now()) ?? 0) > NEAR_DAYS;
	const near = days.filter((key) => !isLater(key));
	const later = days.filter(isLater);
	const plannedOn = (key: string) =>
		planned.filter(({ nextDueAt }) => dueDayKey(nextDueAt) === key);
	const laterCount = later.reduce((sum, key) => sum + plannedOn(key).length, 0);
	const dayList = (keys: string[]) => (
		<View style={{ gap: 8 }}>
			{keys.map((key) => (
				<View key={key} style={{ flexDirection: 'row', gap: 14 }}>
					{key ? <DayLeaf dayKey={key} /> : null}
					<View style={{ flex: 1, minWidth: 0 }}>
						<Rows completion={completion} chores={plannedOn(key)} dated={key !== ''} />
					</View>
				</View>
			))}
		</View>
	);
	return (
		<>
			{!quiet || nothingForMe ? (
				<Moving>
					<Section title={t(nothingForMe ? 'chores.page.nothingForMe' : 'chores.groups.today')}>
						{quiet ? (
							next ? (
								<Rows completion={completion} chores={[next]} />
							) : (
								<Typography color="mutedForeground">{t('chores.page.noOwnChore')}</Typography>
							)
						) : (
							<Rows completion={completion} chores={dueToday} lead={lead} />
						)}
					</Section>
				</Moving>
			) : null}
			{!quiet && next ? (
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

/** The day once, on the left of everything that falls due on it. */
function DayLeaf({ dayKey }: { dayKey: string }) {
	const date = new Date(`${dayKey}T12:00:00Z`);
	return (
		<View
			accessible
			accessibilityLabel={`${weekday.format(date)} ${Number(dayKey.slice(8))}`}
			style={{ minWidth: 28, paddingTop: 10, alignItems: 'center' }}
		>
			<Typography variant="meta" color="mutedForeground" style={{ fontSize: 12, lineHeight: 16 }}>
				{shortWeekday(date, locale, 'Europe/Berlin')}
			</Typography>
			<Typography variant="strong">{Number(dayKey.slice(8))}</Typography>
		</View>
	);
}

/** Only what falls due on the day picked in the week. */
function PickedDay({
	chores,
	completion,
	day,
	onShowAll,
}: {
	chores: Chore[];
	completion: Completion;
	day: number;
	onShowAll: () => void;
}) {
	const t = useT();
	const due = choresOfDay(chores, day);
	return (
		<Moving>
			<Section title={dayTitle(day)} action={t('chores.page.showAll')} onAction={onShowAll}>
				{due.length === 0 ? (
					<Typography color="mutedForeground">{t('chores.page.dayFree')}</Typography>
				) : (
					<Rows completion={completion} chores={due} />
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
					router.push({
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
					<Row onPress={() => router.push('/new-chore')}>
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
		</>
	);
}

/** Who did how much this month: a name and how many chores they did. */
function MonthDone({ counts }: { counts: Record<string, number> }) {
	const t = useT();
	const flat = useFlat();
	const { people } = usePeople();
	const active = people.filter((person) => person.active);
	const done = active.reduce((sum, person) => sum + (counts[person.id] ?? 0), 0);
	if (done === 0) return null;
	return (
		<Fold
			title={t('chores.fairness.title')}
			aside={`${t('chores.fairness.doneIn', { month: monthName.format(new Date()) })} ${done}`}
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
