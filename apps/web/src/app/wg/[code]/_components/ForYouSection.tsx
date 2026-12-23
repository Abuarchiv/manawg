'use client';

import { useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef } from 'react';
import { StageSheet } from '@/components/wg/Stage';
import type { ChoreDue } from '@/composition/dashboard-data';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import { calendarDayDistance } from '@/features/chores/chore-status';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { StartStage } from './StartStage';
import { isDebt, TodayRows } from './TodayRows';

const HEADING_ID = 'today-heading';
const NOW_ID = 'today-now';
const LATER_ID = 'today-later';

/** Due today or before; an unreadable date counts as due. */
const isDue = (item: TodayImportantItem) =>
	item.kind === 'chore' &&
	item.isPersonal &&
	(calendarDayDistance(item.expectedNextDueAt ?? '', Date.now()) ?? 0) <= 0;

interface ForYouSectionProps {
	items: TodayImportantItem[];
	/** Named on the stage while none of the rows is a chore. */
	nextOwnChore: ChoreDue | undefined;
	/** Done here without a connection: stays on the stage until it is sent. */
	waitingChore: ChoreDue | undefined;
	/** Title of the chore the member finished last today. */
	doneToday: string | undefined;
	hasPlan: boolean;
	choresHref: string;
	completion: HomeChoreCompletion;
	/** Takes the place of the next chore at the top (the invitation of a new or one-person flat). */
	stage?: ReactNode;
	/** First thing on the white sheet: who did something. */
	tray?: ReactNode;
	/** The entry that opens the feed, below what is due now. */
	lead?: ReactNode;
	/** The rest of the page, inside the same white sheet. */
	children: ReactNode;
}

/**
 * The pressed button is gone once its chore is done. Focus goes on to the chore that was taken
 * back, else to the heading; without this it would fall back to the start of the document.
 */
function useFocusAfterCompletion(
	settled: HomeChoreCompletion['settled'],
	items: TodayImportantItem[],
) {
	const due = useRef(settled);
	useEffect(() => {
		due.current = settled;
	}, [settled]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: a chore taken back is there only with the next read
	useEffect(() => {
		if (!due.current) return;
		const timer = setTimeout(() => {
			const returnedId = due.current?.returnedChoreId;
			const heading = document.getElementById(HEADING_ID);
			const active = document.activeElement;
			const lost = !active || active === document.body || active.id === 'main';
			if (!lost && active !== heading) {
				due.current = null;
				return;
			}
			const returned =
				returnedId &&
				document.querySelector<HTMLElement>(`[data-complete="${CSS.escape(returnedId)}"]`);
			(returned || heading)?.focus({ preventScroll: true });
			if (returned || !returnedId) due.current = null;
		}, 300);
		return () => clearTimeout(timer);
	}, [settled, items]);
}

/**
 * The start page's top: what the member has to do. First chore on the stage, what else is due now
 * right below the faces, everything that can wait after the first post.
 */
export function ForYouSection({
	items,
	nextOwnChore,
	waitingChore,
	doneToday,
	hasPlan,
	choresHref,
	completion,
	stage,
	tray,
	lead,
	children,
}: ForYouSectionProps) {
	const t = useTranslations('home.forYou');
	const reducedMotion = useReducedMotion();
	useFocusAfterCompletion(completion.settled, items);
	const first = items.find((item) => item.kind === 'chore' && item.isPersonal && item.entityId);
	// While the stage still shows the chore just done, the next one keeps its place in the rows. A
	// day that is done stays done: a chore of tomorrow does not take its place.
	const chore =
		stage || completion.done || (doneToday && first && !isDue(first)) ? undefined : first;
	const rest = items.filter((item) => item !== chore && item.kind !== 'shopping');
	const now = rest.filter((item) => isDue(item) || isDebt(item));

	return (
		<>
			<section aria-labelledby={HEADING_ID}>
				<h2 id={HEADING_ID} tabIndex={-1} className="sr-only">
					{t('heading')}
				</h2>
				{stage ?? (
					<StartStage
						chore={chore}
						later={rest.filter((item) => item.kind === 'chore')}
						onShowLater={() => {
							const rows = document.getElementById(NOW_ID) ?? document.getElementById(LATER_ID);
							rows?.scrollIntoView({
								behavior: reducedMotion ? 'auto' : 'smooth',
								block: 'center',
							});
							rows?.focus({ preventScroll: true });
						}}
						nextOwn={nextOwnChore}
						waiting={waitingChore}
						doneToday={doneToday}
						hasPlan={hasPlan}
						choresHref={choresHref}
						completion={completion}
					/>
				)}
				<StageSheet className="gap-5 pb-0 empty:pb-4">
					{tray}
					<TodayRows id={NOW_ID} items={now} completion={completion} />
					{lead}
					<TodayRows
						id={LATER_ID}
						items={rest.filter((item) => !now.includes(item))}
						completion={completion}
					/>
				</StageSheet>
			</section>
			{/* Without a lead and rows the sheet above is only its round edge. */}
			<div className="relative flex min-w-0 flex-col gap-8 px-5 pt-8 pb-4 [section:has(>.stage-sheet:empty)+&]:-mt-4 [section:has(>.stage-sheet:empty)+&]:pt-0">
				{children}
			</div>
		</>
	);
}
