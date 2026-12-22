'use client';

import { ChevronDown } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@/components/animate-ui/primitives/base/collapsible';
import { Button } from '@/components/ui/button';
import { StageSheet } from '@/components/wg/Stage';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { StartStage } from './StartStage';
import { TodayRow } from './TodayRow';

const ROWS_VISIBLE = 3;

interface ForYouSectionProps {
	items: TodayImportantItem[];
	/** The dashboard read has answered at least once. */
	loaded: boolean;
	failed: boolean;
	completion: HomeChoreCompletion;
	/** Takes the place of the next chore at the top (the invitation of a new or one-person flat). */
	stage?: ReactNode;
	/** First thing on the white sheet, above the rows. */
	lead?: ReactNode;
	/** The rest of the page, inside the same white sheet. */
	children: ReactNode;
}

/** The start page's top: what the member has to do. First chore on the stage, the rest as rows. */
export function ForYouSection({
	items,
	loaded,
	failed,
	completion,
	stage,
	lead,
	children,
}: ForYouSectionProps) {
	const t = useTranslations('home.forYou');
	const [moreOpen, setMoreOpen] = useState(false);
	const reducedMotion = useReducedMotion();
	const chore = stage ? undefined : items.find((item) => item.kind === 'chore' && item.entityId);
	const rest = items.filter((item) => item !== chore && item.kind !== 'shopping');
	const visible = rest.slice(0, ROWS_VISIBLE);
	const more = rest.slice(ROWS_VISIBLE);

	// Once done, the chore and its button disappear: move focus to the heading, otherwise it would fall back to body.
	const doneSeen = useRef(0);
	const needsFocus = useRef(false);
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs on a new completion and on a new list (after reload)
	useEffect(() => {
		if (completion.doneTick !== doneSeen.current) {
			doneSeen.current = completion.doneTick;
			needsFocus.current = true;
		}
		if (!needsFocus.current) return;
		const timer = setTimeout(() => {
			const active = document.activeElement;
			if (active && active !== document.body) return;
			needsFocus.current = false;
			document.getElementById('today-heading')?.focus({ preventScroll: true });
		}, 300);
		return () => clearTimeout(timer);
	}, [completion.doneTick, items]);

	const rows = (list: TodayImportantItem[]) =>
		list.map((item) => (
			<TodayRow
				key={`${item.kind}:${item.entityId ?? item.href}`}
				item={item}
				completion={completion}
			/>
		));

	return (
		<>
			<section aria-labelledby="today-heading">
				<h2 id="today-heading" tabIndex={-1} className="sr-only">
					{t('heading')}
				</h2>
				{stage ?? (
					<StartStage chore={chore} loaded={loaded} failed={failed} completion={completion} />
				)}
				{rest.length > 0 && (
					<StageSheet className="gap-5 pb-0">
						{lead}
						<div>
							<ul className="flex flex-col">{rows(visible)}</ul>
							{more.length > 0 && (
								<Collapsible open={moreOpen} onOpenChange={setMoreOpen}>
									<CollapsiblePanel {...(reducedMotion ? { transition: { duration: 0 } } : {})}>
										<ul className="flex flex-col">{rows(more)}</ul>
									</CollapsiblePanel>
									<CollapsibleTrigger
										render={<Button variant="secondary" className="group mt-2 w-full" />}
									>
										{moreOpen ? t('showLess') : t('showMore', { count: String(more.length) })}
										<ChevronDown
											className="transition-transform group-aria-expanded:rotate-180"
											aria-hidden
										/>
									</CollapsibleTrigger>
								</Collapsible>
							)}
						</div>
					</StageSheet>
				)}
			</section>
			{rest.length > 0 ? (
				<div className="flex min-w-0 flex-col gap-8 px-5 pt-8 pb-4">{children}</div>
			) : (
				<StageSheet>
					{lead}
					{children}
				</StageSheet>
			)}
		</>
	);
}
