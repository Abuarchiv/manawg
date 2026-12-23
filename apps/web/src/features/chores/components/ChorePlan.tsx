'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { berlinDayKey, toBerlinDayKey } from '@/core/utils/berlin-day';
import { dueDayKey } from '@/features/chores/chore-due-date';
import { type ChoreGroupKey, getChoreStatus, needsSomeone } from '@/features/chores/chore-status';
import type { PlanDay } from '@/features/chores/chore-week';
import type { OpenChore } from '@/features/chores/components/ChoreFace';
import { ChoreRow } from '@/features/chores/components/ChoreRow';
import { longDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { DoneChore, ExpectedChore } from '@/features/chores/components/DoneLines';
import { useSmoothHeight } from '@/features/chores/components/use-row-motion';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import { pendingKeys } from '@/features/chores/pending-keys';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import styles from './chores.module.css';

/** Chores shown below a picked day, so the plan does not end there. */
const FOLLOWING = 3;

function PlanSection({
	id,
	title,
	action,
	appear = false,
	children,
}: {
	id: string;
	title: ReactNode;
	action?: { label: string; onClick: () => void } | false;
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

/**
 * The chores by when they are due, or only those of the day picked on the calendar. One stands out
 * as a poster: the viewer's own next one, otherwise the first that needs somebody.
 */
export function ChorePlan({
	plan,
	memberId,
	day,
	onShowAll,
	onAdd,
	onOpen,
	onSkip,
}: {
	plan: ChoresPageState;
	memberId: string;
	/** The day picked on the calendar. */
	day: PlanDay<PlanChore> | undefined;
	onShowAll: () => void;
	/** Opens the form for the picked day. */
	onAdd: () => void;
	onOpen: OpenChore;
	onSkip: (chore: PlanChore) => void;
}) {
	const t = useTranslations('chores.page');
	const tGroups = useTranslations('chores.groups');
	const tAbsence = useTranslations('chores.absence');
	const locale = useLocale() as Locale;
	const { actions, choreGroups, memberLookup, overdueFilter } = plan;
	const { finished, settledId } = actions;

	const isMine = (chore: PlanChore) => chore.assignedMemberId === memberId;
	const listed = choreGroups.flatMap(({ chores }) => chores);
	const pickLead = (chores: PlanChore[]) =>
		chores.find(isMine) ?? chores.find((chore) => needsSomeone(chore, memberId));
	const lead = pickLead(listed);
	const [firstLeadId] = useState(lead?.id);

	const row = (chore: PlanChore, large = chore === lead) => {
		const entry = finished.get(chore.id);
		const after = plan.chores.find(({ id }) => id === chore.id);
		return (
			<ChoreRow
				key={chore.id}
				large={large}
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
			onOpen={onOpen}
		/>
	);
	const settled = (chore: PlanChore) => !finished.has(chore.id);

	if (day) {
		const due = listed
			.filter((chore) => dueDayKey(chore.nextDueAt) === day.key)
			.sort((a, b) => Number(isMine(b)) - Number(isMine(a)));
		const poster = due.find(isMine) ?? due[0];
		const done = day.done.filter(settled);
		const expected = day.expected.filter(settled);
		const following = listed
			.filter((chore) => toBerlinDayKey(chore.nextDueAt) > day.key)
			.sort((a, b) => a.nextDueAt.localeCompare(b.nextDueAt))
			.slice(0, FOLLOWING);
		return (
			<>
				<PlanSection
					key={day.key}
					id="chore-day"
					title={longDay(`${day.key}T12:00:00Z`, locale)}
					action={{ label: t('showAll'), onClick: onShowAll }}
				>
					{due.length + done.length + expected.length === 0 && (
						<>
							<p className="text-body text-muted-foreground">{t('dayFree')}</p>
							{day.key >= berlinDayKey(new Date()) && (
								<Button variant="secondary" className="mt-3 self-start" onClick={onAdd}>
									{t('addForDay')}
								</Button>
							)}
						</>
					)}
					<ul className="flex flex-col">
						{due.map((chore) => row(chore, chore === poster))}
						{done.map(doneRow)}
						{expected.map((chore) => (
							<ExpectedChore key={`expected-${chore.id}`} chore={chore} onOpen={onOpen} />
						))}
					</ul>
				</PlanSection>
				{following.length > 0 && (
					<PlanSection key={`after-${day.key}`} id="chore-after" title={t('following')}>
						<ul className="flex flex-col">{following.map((chore) => row(chore, false))}</ul>
					</PlanSection>
				)}
			</>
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

	const today = berlinDayKey(new Date());
	// The own chore of another day leaves its group and stands right below today.
	const next =
		lead && isMine(lead) && ['planned', 'unknown'].includes(getChoreStatus(lead.nextDueAt).state)
			? lead
			: undefined;
	const group = (key: ChoreGroupKey) =>
		choreGroups.find((entry) => entry.key === key)?.chores.filter((chore) => chore !== next) ?? [];
	const doneToday = plan.chores.filter(
		(chore) =>
			settled(chore) && chore.lastCompletedAt && dueDayKey(chore.lastCompletedAt) === today,
	);
	const dueToday = group('today');
	const quiet = dueToday.length + doneToday.length === 0;
	const nothingForMe = (!lead || !isMine(lead) || next) && !doneToday.some(byMe);
	const absences = {
		label: tAbsence('title'),
		onClick: () => plan.absences.setOpen(true),
	};
	const poster = next && <ul className="flex flex-col">{row(next)}</ul>;
	const showToday = !quiet || nothingForMe;
	return (
		<>
			{showToday && (
				<PlanSection
					id="chore-group-today"
					title={nothingForMe ? t('nothingForMe') : tGroups('today')}
					action={absences}
					appear={dueToday.length === 0 && doneToday.every(({ id }) => id === settledId) && !quiet}
				>
					{quiet ? (
						(poster ?? <p className="text-body text-muted-foreground">{t('noOwnChore')}</p>)
					) : (
						<ul className="flex flex-col">
							{dueToday.map((chore) => row(chore))}
							{doneToday.map(doneRow)}
						</ul>
					)}
				</PlanSection>
			)}
			{!quiet && poster && (
				<PlanSection id="chore-next" title={t('nextForMe')} appear={next?.id !== firstLeadId}>
					{poster}
				</PlanSection>
			)}
			{(['overdue', 'week', 'later'] as const).map((key, index) => {
				const chores = group(key);
				return (
					chores.length > 0 && (
						<PlanSection
							key={key}
							id={`chore-group-${key}`}
							title={tGroups(key)}
							action={!showToday && index === 0 && absences}
						>
							<ul className="flex flex-col">{chores.map((chore) => row(chore))}</ul>
						</PlanSection>
					)
				);
			})}
		</>
	);
}
