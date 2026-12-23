'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDownIcon } from '@/components/ui/icons';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { TodayRow } from './TodayRow';

const ROWS_VISIBLE = 3;

/** Money the member still owes; never hidden behind "show more". */
export const isDebt = (item: TodayImportantItem): boolean => (item.amountCents ?? 0) < 0;

/** Rows below each other; what is done closes up, and the last one takes the gap above with it. */
export function TodayRows({
	id,
	items,
	completion,
}: {
	id: string;
	items: TodayImportantItem[];
	completion: HomeChoreCompletion;
}) {
	const t = useTranslations('home.forYou');
	const [moreOpen, setMoreOpen] = useState(false);
	const reducedMotion = useReducedMotion();
	const surplus = items.filter((item) => !isDebt(item)).slice(ROWS_VISIBLE);
	const shown = moreOpen ? items : items.filter((item) => !surplus.includes(item));

	const folded = { height: 0, opacity: 0 };
	const fold = {
		initial: folded,
		animate: { height: 'auto', opacity: 1 },
		exit: folded,
		transition: { duration: reducedMotion ? 0 : 0.22, ease: [0.3, 0, 0.1, 1] as const },
	};

	return (
		<AnimatePresence initial={false}>
			{items.length > 0 && (
				<motion.div key="rows" {...fold} className="group/rows -mx-5 overflow-clip not-first:-mt-5">
					<div
						id={id}
						tabIndex={-1}
						className="px-5 outline-none group-[:not(:first-child)]/rows:pt-3"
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
						{surplus.length > 0 && (
							<Button
								variant="secondary"
								className="mt-2 mb-1 w-full"
								aria-expanded={moreOpen}
								aria-controls={id}
								onClick={() => setMoreOpen((open) => !open)}
							>
								{moreOpen ? t('showLess') : t('showMore', { count: String(surplus.length) })}
								<ChevronDownIcon
									className={`transition-transform ${moreOpen ? 'rotate-180' : ''}`}
									aria-hidden
								/>
							</Button>
						)}
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
