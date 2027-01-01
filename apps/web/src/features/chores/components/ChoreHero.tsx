'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, type ReactNode, useCallback } from 'react';
import { DrawerTitle } from '@/components/ui/drawer';
import {
	LEAD_CARD,
	LEAD_TITLE,
	LEAD_WORDS,
	LeadPhoto,
	PersonPanel,
} from '@/components/wg/lead-card';
import { useWg } from '@/components/wg/WgContextProvider';
import { getChoreStatus } from '@/features/chores/chore-status';
import { titleFit } from '@/features/chores/components/ChoreFace';
import { capitalised } from '@/features/chores/components/chore-cadence';
import { formatDay, shortDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { noteChecklist } from '@/features/chores/note-checklist';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { choreThing } from '@/shared/things';

/** The chore on its card, in the colour of whose turn it is. */
export function ChoreHero({
	chore,
	person,
	photo,
	children,
}: {
	chore: PlanChore;
	person: string | null;
	photo: HTMLElement | null;
	/** Who, when and how often. */
	children: ReactNode;
}) {
	const locale = useLocale() as Locale;
	const fly = useCallback(
		(node: HTMLDivElement | null) => flyPhoto(photo, node?.querySelector('img') ?? null),
		[photo],
	);
	return (
		<PersonPanel name={person} className="mx-5 shrink-0">
			<div ref={fly} className={cn(LEAD_CARD, 'justify-center gap-2 py-2')}>
				<LeadPhoto thing={choreThing(chore.title, locale)} />
				<DrawerTitle
					className={cn(
						LEAD_TITLE,
						LEAD_WORDS,
						'text-left text-[length:min(1.75rem,var(--fit))] @max-[14rem]:text-[1.75rem]',
					)}
					style={{ '--fit': titleFit(chore.title, 54) } as CSSProperties}
				>
					{chore.title}
				</DrawerTitle>
				<div className={cn(LEAD_WORDS, 'flex min-w-0 flex-col text-meta [overflow-wrap:anywhere]')}>
					{children}
				</div>
				{chore.notes && !noteChecklist(chore.notes) && (
					<p
						className={cn(
							LEAD_WORDS,
							'text-meta whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]',
						)}
					>
						{chore.notes}
					</p>
				)}
			</div>
		</PersonPanel>
	);
}

export function DueValue({ iso }: { iso: string }) {
	const { timeZone } = useWg().wg;
	const t = useTranslations('chores.sheet');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { state, label } = getChoreStatus(iso, timeZone);
	if (state === 'unknown') return render(label);
	const date = shortDay(iso, locale, timeZone);
	const day =
		state === 'due'
			? t('today', { date })
			: label.key === 'chores.status.tomorrow'
				? t('tomorrow', { date })
				: capitalised(
						formatDay(iso, locale, timeZone, { weekday: 'long', day: 'numeric', month: 'short' }),
					);
	if (state !== 'overdue') return day;
	return (
		<>
			{day}, <b className="font-semibold">{render(label)}</b>
		</>
	);
}
