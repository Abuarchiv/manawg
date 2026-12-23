'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { berlinDayKey, toBerlinDayKey } from '@/core/utils/berlin-day';
import type { PlanDay } from '@/features/chores/chore-week';
import type { OpenChore } from '@/features/chores/components/ChoreFace';
import { ChoreRow, DoneChore } from '@/features/chores/components/ChoreRow';
import { longDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import { pendingKeys } from '@/features/chores/pending-keys';
import type { Locale } from '@/shared/i18n/locale';

/** Chores shown below a picked day, so the plan does not end there. */
const FOLLOWING = 3;

function PlanSection({
	id,
	title,
	action,
	children,
}: {
	id: string;
	title: ReactNode;
	action?: { label: string; onClick: () => void } | false;
	children: ReactNode;
}) {
	return (
		<section
			aria-labelledby={id}
			className="flex min-w-0 flex-col gap-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-250"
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

/** The chores by when they are due, or only those of the day picked on the calendar. */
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
	const { actions, memberLookup, overdueFilter } = plan;

	// One chore stands out: the own one that is due, otherwise whatever comes first.
	const lead =
		plan.choreGroups
			.filter(({ key }) => key === 'today' || key === 'overdue')
			.flatMap(({ chores }) => chores)
			.find((chore) => chore.assignedMemberId === memberId) ?? plan.choreGroups[0]?.chores[0];

	const row = (chore: PlanChore, large = chore === lead) => (
		<ChoreRow
			key={chore.id}
			large={large}
			chore={chore}
			assignee={memberLookup(chore.assignedMemberId).name}
			isMine={chore.assignedMemberId === memberId}
			busy={plan.choreBusy(chore)}
			completing={plan.isPending(chore.id)}
			completed={plan.isPending(pendingKeys.completed(chore.id))}
			highlighted={plan.highlightedId === chore.id}
			onOpen={onOpen}
			onComplete={(done) => void actions.handleComplete(done)}
			onTakeOver={(taken) => void actions.handleTakeOver(taken)}
			onSkip={onSkip}
		/>
	);

	if (day) {
		const following = plan.choreGroups
			.flatMap(({ chores }) => chores)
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
					{day.due.length + day.done.length === 0 && (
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
						{day.due.map((chore) => row(chore, true))}
						{day.done.map((chore) => (
							<DoneChore
								key={`done-${chore.id}`}
								chore={chore}
								isMine={chore.lastCompletedByName === memberLookup(memberId).name}
								onOpen={onOpen}
							/>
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
	return plan.choreGroups.map((group, index) => (
		<PlanSection
			key={group.key}
			id={`chore-group-${group.key}`}
			title={tGroups(group.key)}
			action={
				index === 0 && {
					label: tAbsence('title'),
					onClick: () => plan.absences.setOpen(true),
				}
			}
		>
			<ul className="flex flex-col">{group.chores.map((chore) => row(chore))}</ul>
		</PlanSection>
	));
}
