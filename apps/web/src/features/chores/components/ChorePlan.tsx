'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Fold } from '@/components/wg/Fold';
import { useWg } from '@/components/wg/WgContextProvider';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { dayKeyOf } from '@/core/utils/flat-day';
import { formatShortDateRange } from '@/core/utils/time';
import { dueDayKey } from '@/features/chores/chore-due-date';
import { type ChoreGroupKey, getChoreStatus, needsSomeone } from '@/features/chores/chore-status';
import type { PlanDay } from '@/features/chores/chore-week';
import type { OpenChore } from '@/features/chores/components/ChoreFace';
import { ChoreRow } from '@/features/chores/components/ChoreRow';
import { formatDay, longDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { DoneChore, ExpectedChore } from '@/features/chores/components/DoneLines';
import { useSmoothHeight } from '@/features/chores/components/use-row-motion';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import { pendingKeys } from '@/features/chores/pending-keys';
import { shortWeekday } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import styles from './chores.module.css';

/** What is further ahead than these days waits behind a row. */
const NEAR_DAYS = 7;
/** So few entries further ahead stay in sight. */
const FEW_LATER = 2;

function PlanSection({
	id,
	title,
	action,
	appear = false,
	children,
}: {
	id: string;
	title: ReactNode;
	action?: { label: string; onClick: () => void };
	/** It turns up in a plan that is already on screen: it unfolds and takes no tap meant for the row before. */
	appear?: boolean;
	children: ReactNode;
}) {
	const ref = useSmoothHeight<HTMLElement>('section', appear);
	const [late] = useState(appear);
	return (
		<section
			ref={ref}
			aria-labelledby={id}
			className={cn(
				'flex min-w-0 flex-col gap-1',
				late
					? styles.settle
					: 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-250',
			)}
		>
			<div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3">
				<h2 id={id} className="min-w-0">
					{title}
				</h2>
				{action && (
					<Button variant="ghost" size="sm" className="-mr-3.5 ml-auto" onClick={action.onClick}>
						{action.label}
					</Button>
				)}
			</div>
			{children}
		</section>
	);
}

/** The day once, on the left of everything that happens on it. */
function DayLeaf({ dayKey }: { dayKey: string }) {
	const locale = useLocale() as Locale;
	const noon = `${dayKey}T12:00:00Z`;
	return (
		<h3 className="pointer-events-none relative z-1 w-7 shrink-0 pt-2.5 text-center @max-[14rem]:w-auto @max-[14rem]:text-left">
			<span className="sr-only">{longDay(noon, locale, 'UTC')}</span>
			<span aria-hidden className="flex flex-col @max-[14rem]:flex-row @max-[14rem]:gap-1.5">
				<span className="text-xs font-medium text-muted-foreground">
					{shortWeekday(new Date(noon), locale, 'UTC')}
				</span>
				<span className="text-lg leading-6 font-bold">{Number(dayKey.slice(8))}</span>
			</span>
		</h3>
	);
}

/**
 * The chores and events by when they are due, or only those of the day or week picked on the calendar.
 * One stands out in color: what the viewer has to do today, otherwise the first that needs somebody.
 */
export function ChorePlan({
	plan,
	memberId,
	day,
	week,
	onShowAll,
	onAdd,
	onOpen,
	onSkip,
	events,
	eventsLoading,
}: {
	plan: ChoresPageState;
	memberId: string;
	/** The day picked on the calendar. */
	day: PlanDay<PlanChore> | undefined;
	/** The week the calendar was turned to. */
	week: PlanDay<PlanChore>[] | undefined;
	onShowAll: () => void;
	/** Opens the form for the picked day. */
	onAdd: () => void;
	onOpen: OpenChore;
	onSkip: (chore: PlanChore) => void;
	/** Rows of the events by day. */
	events: ReadonlyMap<string, ReactNode[]>;
	/** More rows are on their way. */
	eventsLoading: boolean;
}) {
	const { wg } = useWg();
	const t = useTranslations('chores.page');
	const tGroups = useTranslations('chores.groups');
	const tCommon = useTranslations('common');
	const locale = useLocale() as Locale;
	const { actions, choreGroups, memberLookup, overdueFilter } = plan;
	const { finished, settledId } = actions;

	const isMine = (chore: PlanChore) => chore.assignedMemberId === memberId;
	const listed = choreGroups.flatMap(({ chores }) => chores);
	const pickLead = (chores: PlanChore[]) =>
		chores.find(isMine) ?? chores.find((chore) => needsSomeone(chore, memberId, wg.timeZone));
	const lead = pickLead(listed);
	const [firstLeadId] = useState(lead?.id);
	// The own late chore is what the page opens with. Checking it off must not move the rest around.
	const ownLate =
		Boolean(lead && isMine(lead)) &&
		getChoreStatus(lead?.nextDueAt ?? '', wg.timeZone).state === 'overdue';
	const [lateFirst, setLateFirst] = useState(ownLate);
	// The first look may show what this device remembers; the plan of the server decides.
	const [loaded, setLoaded] = useState(!plan.initialLoading);
	if (!loaded && !plan.initialLoading) {
		setLoaded(true);
		setLateFirst(ownLate);
	}

	const row = (chore: PlanChore, dated = false) => {
		const entry = finished.get(chore.id);
		const after = plan.chores.find(({ id }) => id === chore.id);
		return (
			<ChoreRow
				key={chore.id}
				lead={
					chore === lead &&
					!['planned', 'unknown'].includes(getChoreStatus(chore.nextDueAt, wg.timeZone).state)
				}
				dated={dated}
				chore={chore}
				assignee={memberLookup(chore.assignedMemberId).name}
				memberId={memberId}
				busy={plan.choreBusy(chore)}
				completing={plan.isPending(chore.id)}
				completed={plan.isPending(pendingKeys.completed(chore.id))}
				finished={
					entry && {
						...entry,
						after,
						next: after?.assignedMemberId ? memberLookup(after.assignedMemberId).name : null,
					}
				}
				highlighted={plan.highlightedId === chore.id}
				appear={chore.id === settledId}
				onOpen={onOpen}
				onComplete={(done) => void actions.handleComplete(done)}
				onTakeOver={(taken) => void actions.handleTakeOver(taken)}
				onSkip={onSkip}
			/>
		);
	};
	const byMe = (chore: PlanChore) => chore.lastCompletedByName === memberLookup(memberId).name;
	const doneRow = (chore: PlanChore) => (
		<DoneChore
			key={`done-${chore.id}`}
			chore={chore}
			isMine={byMe(chore)}
			appear={chore.id === settledId}
			undoing={plan.isPending(pendingKeys.undo(chore.id))}
			onUndo={actions.handleUndo}
			onOpen={onOpen}
		/>
	);
	const settled = (chore: PlanChore) => !finished.has(chore.id);

	/** Everything on one day of the calendar. */
	const rowsOf = (day: PlanDay<PlanChore>, dated = false): ReactNode[] => {
		const due = listed
			.filter((chore) => dueDayKey(chore.nextDueAt, wg.timeZone) === day.key)
			.sort((a, b) => Number(isMine(b)) - Number(isMine(a)));
		// Only today's round can still be on its row; earlier days keep theirs.
		const done =
			day.key === dayKeyOf(new Date(), wg.timeZone) ? day.done.filter(settled) : day.done;
		return [
			...due.map((chore) => row(chore, dated)),
			...(events.get(day.key) ?? []),
			...done.map(doneRow),
			...day.expected
				.filter(settled)
				.map((chore) => (
					<ExpectedChore key={`expected-${chore.id}`} chore={chore} onOpen={onOpen} />
				)),
		];
	};
	const dayList = (days: { key: string; rows: ReactNode[] }[]) => (
		<ol className="@container flex flex-col gap-2">
			{days.map(({ key, rows }) => (
				<li key={key} className="flex min-w-0 gap-3.5 @max-[14rem]:flex-col @max-[14rem]:gap-0">
					{key && <DayLeaf dayKey={key} />}
					<ul className="flex min-w-0 flex-1 flex-col">{rows}</ul>
				</li>
			))}
		</ol>
	);

	if (day) {
		const rows = rowsOf(day);
		return (
			<PlanSection
				key={day.key}
				id="chore-day"
				title={formatDay(`${day.key}T12:00:00Z`, locale, 'UTC', {
					weekday: 'long',
					day: 'numeric',
					month: 'short',
				})}
				action={{ label: t('showAll'), onClick: onShowAll }}
			>
				{rows.length === 0 && (
					<>
						<p className="text-body text-muted-foreground">{t('dayFree')}</p>
						{day.key >= dayKeyOf(new Date(), wg.timeZone) && (
							<Button variant="secondary" className="mt-3 self-start" onClick={onAdd}>
								{t('addForDay')}
							</Button>
						)}
					</>
				)}
				<ul className="flex flex-col">{rows}</ul>
			</PlanSection>
		);
	}
	const [first, last] = [week?.[0], week?.at(-1)];
	if (week && first && last) {
		const filled = week
			.map((entry) => ({ key: entry.key, rows: rowsOf(entry, true) }))
			.filter(({ rows }) => rows.length > 0);
		return (
			<PlanSection
				key={first.key}
				id="chore-week"
				title={formatShortDateRange(first.key, last.key, 'UTC', locale)}
				action={{ label: t('showAll'), onClick: onShowAll }}
			>
				{filled.length === 0 && !eventsLoading && (
					<p className="text-body text-muted-foreground">{t('weekFree')}</p>
				)}
				{dayList(filled)}
			</PlanSection>
		);
	}
	if (overdueFilter.active) {
		return (
			<PlanSection
				id="chore-overdue-only"
				title={t('overdueOnly')}
				action={{ label: t('showAll'), onClick: overdueFilter.showAll }}
			>
				<ul className="flex flex-col">{overdueFilter.chores.map((chore) => row(chore))}</ul>
			</PlanSection>
		);
	}

	const today = dayKeyOf(new Date(), wg.timeZone);
	// The own chore of another day leaves its group and stands right below today.
	const next =
		lead &&
		isMine(lead) &&
		['planned', 'unknown'].includes(getChoreStatus(lead.nextDueAt, wg.timeZone).state)
			? lead
			: undefined;
	const group = (key: ChoreGroupKey) =>
		choreGroups.find((entry) => entry.key === key)?.chores.filter((chore) => chore !== next) ?? [];
	const doneToday = plan.chores.filter(
		(chore) =>
			settled(chore) &&
			chore.lastCompletedAt &&
			dueDayKey(chore.lastCompletedAt, wg.timeZone) === today,
	);
	const dueToday = group('today');
	const eventsToday = events.get(today) ?? [];
	const quiet = dueToday.length + doneToday.length + eventsToday.length === 0;
	// A plan that did not load says nothing about today.
	const unknown = Boolean(plan.loadError) && plan.chores.length === 0;
	const nothingForMe = !unknown && (!lead || !isMine(lead) || next) && !doneToday.some(byMe);
	const nextRow = next && <ul className="flex flex-col">{row(next)}</ul>;
	// The own next chore answers for today as well, so nothing else has to say that today is free.
	const showToday = !quiet || (nothingForMe && !next);
	const overdue = group('overdue');
	const planned = group('next');
	// A chore without a readable date has the empty key and stands last.
	const days = [
		...new Set([
			...planned.map(({ nextDueAt }) => dueDayKey(nextDueAt, wg.timeZone)),
			...events.keys(),
		]),
	]
		.filter((key) => key === '' || key > today)
		.sort((a, b) => (a || 'z').localeCompare(b || 'z'));
	const end = new Date(`${today}T12:00:00Z`);
	end.setUTCDate(end.getUTCDate() + NEAR_DAYS);
	const lastNear = end.toISOString().slice(0, 10);
	const near = days.filter((key) => key <= lastNear);
	const later = days.filter((key) => key > lastNear);
	const plannedOn = (key: string) =>
		planned.filter(({ nextDueAt }) => dueDayKey(nextDueAt, wg.timeZone) === key);
	const laterCount = later.reduce(
		(sum, key) => sum + plannedOn(key).length + (events.get(key)?.length ?? 0),
		0,
	);
	const coming = (keys: string[]) =>
		dayList(
			keys.map((key) => ({
				key,
				rows: [
					...plannedOn(key).map((chore) => row(chore, key !== '')),
					...(events.get(key) ?? []),
				],
			})),
		);
	const late = overdue.length > 0 && (
		<PlanSection key="overdue" id="chore-group-overdue" title={tGroups('overdue')}>
			<ul className="flex flex-col">{overdue.map((chore) => row(chore))}</ul>
		</PlanSection>
	);
	return (
		<>
			{lateFirst && late}
			{showToday && (
				<PlanSection
					id="chore-group-today"
					title={quiet ? t('nothingForMe') : tGroups('today')}
					appear={dueToday.length === 0 && doneToday.every(({ id }) => id === settledId) && !quiet}
				>
					{quiet ? (
						<p className="text-body text-muted-foreground">{t('noOwnChore')}</p>
					) : (
						<ul className="flex flex-col">
							{dueToday.map((chore) => row(chore))}
							{eventsToday}
							{doneToday.map(doneRow)}
						</ul>
					)}
				</PlanSection>
			)}
			{nextRow && (
				<PlanSection id="chore-next" title={t('nextForMe')} appear={next?.id !== firstLeadId}>
					{nextRow}
				</PlanSection>
			)}
			{!lateFirst && late}
			{near.length > 0 && (
				<PlanSection id="chore-group-next" title={tGroups('next')}>
					{coming(near)}
				</PlanSection>
			)}
			{later.length > 0 && (
				<Fold
					title={tGroups('later')}
					aside={tCommon('more', { count: laterCount })}
					folds={eventsLoading || laterCount > FEW_LATER}
					// A linked chore and one that is not sent yet stay in sight.
					wanted={later.some((key) =>
						plannedOn(key).some(({ id }) => id === plan.highlightedId || isQueuedCreateId(id)),
					)}
				>
					{coming(later)}
				</Fold>
			)}
		</>
	);
}
