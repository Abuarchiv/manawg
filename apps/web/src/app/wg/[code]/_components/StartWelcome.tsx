'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { PlusIcon } from '@/components/ui/icons';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { RowLink } from '@/components/wg/settings/rows';
import { useWg } from '@/components/wg/WgContextProvider';

const DISMISSED = '1';

/**
 * The greeting at the top of a new flat once a second person lives in it. `visible` is false until the
 * stored dismissal was read, so nothing flashes on load.
 */
export function useStartWelcome() {
	const { wg, identity, members } = useWg();
	// Stable WG/member IDs isolate the preference per WG and member.
	const storageKey = `manawg:start-welcome-dismissed:${wg.id}:${identity.memberId}`;
	const roommates = members.filter((member) => member.active && member.id !== identity.memberId);
	// null until localStorage was read, so the fallback does not flash on load.
	const [status, setStatus] = useState<{ key: string; stored: string | null } | null>(null);
	useEffect(() => {
		try {
			setStatus({ key: storageKey, stored: localStorage.getItem(storageKey) });
		} catch {
			setStatus({ key: storageKey, stored: null });
		}
	}, [storageKey]);

	function dismiss() {
		// The button disappears shortly: move focus to the heading above it first.
		document.getElementById('today-heading')?.focus({ preventScroll: true });
		setStatus({ key: storageKey, stored: DISMISSED });
		try {
			localStorage.setItem(storageKey, DISMISSED);
		} catch {
			// With blocked storage, dismissal still lasts for this mounted view.
		}
	}

	return {
		visible: roommates.length > 0 && status?.key === storageKey && status.stored !== DISMISSED,
		dismiss,
		// The roster is ordered by joining date: the last other active member joined most recently.
		newest: roommates.at(-1),
		justJoined: members.findLast((member) => member.active)?.id === identity.memberId,
	};
}

/** Top of the start page while the flat gets going: who is in, and the first entry to make. */
export function StartWelcome({ newest, justJoined, dismiss }: ReturnType<typeof useStartWelcome>) {
	const t = useTranslations('home.welcome');
	const { wg } = useWg();
	const baseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	return (
		<div data-install-waits className="relative flex min-w-0 flex-col gap-5 pt-1">
			<div className="relative z-1 flex w-[max(62%,11rem)] max-w-full flex-col gap-1.5">
				<p className="text-3xl font-cut text-balance">{t('title')}</p>
				<p className="text-body font-medium text-pretty">
					{justJoined
						? t('descriptionSelfIn')
						: newest && t('descriptionRoommateIn', { name: newest.name })}
				</p>
			</div>
			<ThingPhoto
				thing="keys"
				box={176}
				className="stage-photo absolute -top-2 -right-4 max-w-[46%] object-top"
			/>
			<div className="flex flex-wrap gap-2">
				<Link href={`${baseHref}/expenses?new=1`} className={buttonVariants({ size: 'lg' })}>
					{t('addExpense')}
				</Link>
				<Button variant="ghost" size="lg" className="px-4" onClick={dismiss}>
					{t('dismiss')}
				</Button>
			</div>
		</div>
	);
}

const STEPS = {
	chore: { path: 'chores', thing: 'spray' },
	shopping: { path: 'shopping', thing: 'tote' },
	expense: { path: 'expenses?new=1', thing: 'receipt' },
	wifi: { path: 'pinboard?info=wifi', thing: 'router' },
} as const;

export type FirstStep = keyof typeof STEPS;

/** What the flat has not started with yet, one row each. */
export function FirstSteps({ wgBaseHref, steps }: { wgBaseHref: string; steps: FirstStep[] }) {
	const t = useTranslations('home.firstSteps');
	return (
		<section aria-labelledby="first-steps-heading" className="flex flex-col gap-2">
			<SectionHead id="first-steps-heading">{t('heading')}</SectionHead>
			<ul className="flex flex-col">
				{steps.map((step) => {
					const { path, thing } = STEPS[step];
					return (
						<li key={step}>
							<RowLink
								href={`${wgBaseHref}/${path}`}
								lead={<ThingTile thing={thing} size={40} />}
								label={t(`${step}.title`)}
								detail={t(`${step}.detail`)}
							>
								<PlusIcon className="ml-auto size-6 shrink-0" aria-hidden />
							</RowLink>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
