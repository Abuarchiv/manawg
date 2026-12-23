'use client';

import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { StageSheet } from '@/components/wg/Stage';
import type { ChoreDue } from '@/composition/dashboard-data';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { StartStage } from './StartStage';
import { TodayRow } from './TodayRow';

const ROWS_VISIBLE = 3;
const HEADING_ID = 'today-heading';
const ROWS_ID = 'today-rows';

interface ForYouSectionProps {
	items: TodayImportantItem[];
	/** Named on the stage while none of the rows is a chore. */
	nextOwnChore: ChoreDue | undefined;
	/** Done here without a connection: stays on the stage until it is sent. */
	waitingChore: ChoreDue | undefined;
	hasPlan: boolean;
	choresHref: string;
	completion: HomeChoreCompletion;
	/** Takes the place of the next chore at the top (the invitation of a new or one-person flat). */
	stage?: ReactNode;
	/** First thing on the white sheet, above the rows. */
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

/** The start page's top: what the member has to do. First chore on the stage, the rest as rows. */
export function ForYouSection({
	items,
	nextOwnChore,
	waitingChore,
	hasPlan,
	choresHref,
	completion,
	stage,
	lead,
	children,
}: ForYouSectionProps) {
	const t = useTranslations('home.forYou');
	const [moreOpen, setMoreOpen] = useState(false);
	const reducedMotion = useReducedMotion();
	const rowsRef = useRef<HTMLDivElement>(null);
	useFocusAfterCompletion(completion.settled, items);
	// While the stage still shows the chore just done, the next one keeps its place in the rows.
	const chore =
		stage || completion.done
			? undefined
			: items.find((item) => item.kind === 'chore' && item.entityId);
	const rest = items.filter((item) => item !== chore && item.kind !== 'shopping');
	const shown = moreOpen ? rest : rest.slice(0, ROWS_VISIBLE);

	const folded = { height: 0, opacity: 0 };
	const fold = {
		initial: folded,
		animate: { height: 'auto', opacity: 1 },
		exit: folded,
		transition: { duration: reducedMotion ? 0 : 0.22, ease: [0.3, 0, 0.1, 1] as const },
	};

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
							rowsRef.current?.scrollIntoView({
								behavior: reducedMotion ? 'auto' : 'smooth',
								block: 'center',
							});
							rowsRef.current?.focus({ preventScroll: true });
						}}
						nextOwn={nextOwnChore}
						waiting={waitingChore}
						hasPlan={hasPlan}
						choresHref={choresHref}
						completion={completion}
					/>
				)}
				<StageSheet className="gap-5 pb-0 empty:pb-4">
					{lead}
					<AnimatePresence initial={false}>
						{rest.length > 0 && (
							<motion.div
								key="rows"
								{...fold}
								// The gap to the lead belongs to the rows, so it goes away with the last one.
								className="group/rows -mx-5 overflow-clip not-first:-mt-5"
							>
								<div
									ref={rowsRef}
									id={ROWS_ID}
									tabIndex={-1}
									className="px-5 outline-none group-[:not(:first-child)]/rows:pt-5"
								>
									<ul className="flex flex-col">
										<AnimatePresence initial={false}>
											{shown.map((item) => (
												<motion.li
													key={`${item.kind}:${item.entityId ?? item.href}`}
													{...fold}
													className="-mx-5 overflow-clip"
												>
													<TodayRow item={item} completion={completion} />
												</motion.li>
											))}
										</AnimatePresence>
									</ul>
									{rest.length > ROWS_VISIBLE && (
										<Button
											variant="secondary"
											className="mt-2 mb-1 w-full"
											aria-expanded={moreOpen}
											aria-controls={ROWS_ID}
											onClick={() => setMoreOpen((open) => !open)}
										>
											{moreOpen
												? t('showLess')
												: t('showMore', { count: String(rest.length - ROWS_VISIBLE) })}
											<ChevronDown
												className={`transition-transform ${moreOpen ? 'rotate-180' : ''}`}
												aria-hidden
											/>
										</Button>
									)}
								</div>
							</motion.div>
						)}
					</AnimatePresence>
				</StageSheet>
			</section>
			{/* Without a lead and rows the sheet above is only its round edge. */}
			<div className="relative flex min-w-0 flex-col gap-8 px-5 pt-8 pb-4 [section:has(>.stage-sheet:empty)+&]:-mt-4 [section:has(>.stage-sheet:empty)+&]:pt-0">
				{children}
			</div>
		</>
	);
}
