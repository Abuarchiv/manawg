import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { getNextEvents } from '@/composition/dashboard-next-events';
import { getForYouItems, isFreeDueChore } from '@/composition/dashboard-today';
import { tellActivity } from '@/composition/stories';
import { calendarDayDistance } from '@/features/chores/chore-status';
import type { Chore } from '@/features/chores/components/chore-types';
import { Board } from '~/components/board';
import { type FirstStep, FirstSteps } from '~/components/first-steps';
import { FeedRows, TodayRows } from '~/components/home-rows';
import { ChoreStage, DoneStage, FreeStage, WelcomeStage } from '~/components/home-stage';
import { InviteRow } from '~/components/invite-row';
import { Screen } from '~/components/screen';
import { HomeSkeleton } from '~/components/skeleton';
import { UpdateRow } from '~/components/update-row';
import { locale } from '~/lib/i18n';
import { openRounds } from '~/lib/open-rounds';
import { usePeople } from '~/lib/people';
import { useBoard, useChores, useDashboard, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useCompleteChore } from '~/lib/use-complete-chore';
import { useShownDashboard } from '~/lib/use-shown-dashboard';
import { useNow, useToday } from '~/lib/use-today';
import { useUpcomingEvents } from '~/lib/use-upcoming-events';

/** A notification can change the flat while this page stays; what it remembers belongs to one flat. */
export default function Home() {
	return <HomePage key={useFlat().code} />;
}

function HomePage() {
	const flat = useFlat();
	const dashboard = useDashboard();
	const data = useShownDashboard(dashboard.data);
	const chores = useChores();
	const members = useMembers();
	const board = useBoard();
	const { people, find } = usePeople();
	const { complete, doneIds } = useCompleteChore();
	const { query: events, dates } = useUpcomingEvents();
	const now = useToday();
	const minute = useNow();
	// The chore just done keeps the green panel until the page is left; a failed one does not.
	const [finished, setFinished] = useState<Chore | null>(null);
	const navigation = useNavigation();
	useEffect(() => navigation.addListener('blur', () => setFinished(null)), [navigation]);
	const own = find(flat.memberId)?.name ?? flat.name;

	return (
		<Screen
			title={flat.name}
			queries={[
				dashboard,
				chores,
				members,
				board,
				// Reloads with the page, which also stands without it.
				{ data: null, isPending: false, error: null, refetch: events.refetch },
			]}
			loadError={{ key: 'home.loadError.lead' }}
			skeleton={<HomeSkeleton />}
		>
			{() => {
				if (!data) return null;
				const plan = chores.data?.chores ?? [];
				const items = openRounds(
					getForYouItems({
						...data,
						shareCode: flat.code,
						currentMemberId: flat.memberId,
						locale,
						timeZone: flat.timeZone,
						now,
					}),
					plan,
				);
				const told = tellActivity(data.activity, flat.timeZone);
				const doneToday = told.find(
					({ kind, memberId, timestamp }) =>
						kind === 'chore' &&
						memberId === flat.memberId &&
						calendarDayDistance(timestamp, now, flat.timeZone) === 0,
				)?.subjects[0];

				const justDone =
					finished &&
					(doneIds.has(finished.id) ||
						plan.find(({ id }) => id === finished.id)?.nextDueAt !== finished.nextDueAt)
						? finished
						: null;
				const first = items.find(
					(item) =>
						item.kind === 'chore' && item.isPersonal && plan.some(({ id }) => id === item.entityId),
				);
				const isDue =
					(calendarDayDistance(first?.expectedNextDueAt ?? '', now, flat.timeZone) ?? 0) <= 0;
				const chore = justDone || (doneToday && !isDue) ? undefined : first;
				const rows = items
					.filter((item) => item !== chore && !(justDone && item.entityId === justDone.id))
					.sort((a, b) => Number(a.kind === 'shopping') - Number(b.kind === 'shopping'))
					.concat(getNextEvents({ shareCode: flat.code, events: dates, now: minute, locale }));
				const next = plan
					.filter(({ assignedMemberId }) => assignedMemberId === flat.memberId)
					.filter(({ nextDueAt }) => (calendarDayDistance(nextDueAt, now, flat.timeZone) ?? 0) > 0)
					.sort((a, b) => a.nextDueAt.localeCompare(b.nextDueAt))[0];

				const hasPlan = plan.length > 0;
				const alone = people.filter((person) => person.active).length < 2;
				const welcome = alone && !hasPlan;
				const started = {
					chore: hasPlan,
					shopping: data.setup?.hasShoppingItem ?? true,
					expense: data.setup?.hasExpense ?? true,
				};
				// The stage already asks for the rota, unless it asks for the invitation.
				const steps = (['chore', 'shopping', 'expense'] satisfies FirstStep[]).filter(
					(step) => !started[step] && (step !== 'chore' || welcome),
				);
				const absentees = new Map(
					(data.absentMembers ?? []).flatMap(({ id, memberId }) => (id ? [[id, memberId]] : [])),
				);
				const authors = new Map(
					data.myOpenAnnouncements.flatMap(({ id, authorMemberId }) =>
						authorMemberId ? [[id, authorMemberId]] : [],
					),
				);
				const takeable = items.some((item) => isFreeDueChore(item, flat.timeZone, now));

				return (
					<>
						{justDone ? (
							<DoneStage name={own} title={justDone.title} />
						) : welcome ? (
							<WelcomeStage />
						) : chore ? (
							<ChoreStage
								name={own}
								item={chore}
								onComplete={() => {
									const target = plan.find(({ id }) => id === chore.entityId);
									if (!target) return;
									setFinished(target);
									void complete(target).then((refused) => {
										if (refused) setFinished((shown) => (shown?.id === target.id ? null : shown));
									});
								}}
							/>
						) : takeable && !doneToday && hasPlan ? null : (
							<FreeStage
								hasPlan={hasPlan}
								doneToday={doneToday}
								next={next && { title: next.title, dueAt: next.nextDueAt }}
							/>
						)}
						<TodayRows
							items={rows}
							chores={plan}
							absentees={absentees}
							authors={authors}
							dates={dates}
							doneIds={doneIds}
							onComplete={(target) => void complete(target)}
							nameOf={(id) => find(id)?.name}
						/>
						<UpdateRow />
						{alone && !welcome ? <InviteRow /> : null}
						<Board quiet={alone} />
						{told.length > 0 ? <FeedRows stories={told} /> : null}
						{(!hasPlan || told.length === 0) && steps.length > 0 ? (
							<FirstSteps steps={steps} />
						) : null}
					</>
				);
			}}
		</Screen>
	);
}
