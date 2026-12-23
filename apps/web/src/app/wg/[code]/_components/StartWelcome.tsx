'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { useWg } from '@/components/wg/WgContextProvider';
import posthog from '@/shared/lib/analytics';
import { InviteCard } from './InviteCard';
import { isWelcomeHidden, welcomeDismissalValue } from './welcome-dismissal';

/**
 * The invitation at the top of a flat that is new or still has one member. `visible` is false until
 * the stored dismissal was read, so nothing flashes on load.
 */
export function useStartWelcome() {
	const { wg, identity, members } = useWg();
	// Stable WG/member IDs isolate the preference per WG and member.
	const storageKey = `manawg:start-welcome-dismissed:${wg.id}:${identity.memberId}`;
	const roommates = members.filter((member) => member.active && member.id !== identity.memberId);
	const hasRoommates = roommates.length > 0;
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
		if (!hasRoommates) posthog.capture('invite_card_dismissed');
		const stored = welcomeDismissalValue(Date.now(), !hasRoommates);
		setStatus({ key: storageKey, stored });
		try {
			localStorage.setItem(storageKey, stored);
		} catch {
			// With blocked storage, dismissal still lasts for this mounted view.
		}
	}

	const visible =
		status?.key === storageKey && !isWelcomeHidden(status.stored, Date.now(), !hasRoommates);
	return {
		visible,
		dismiss,
		// The roster is ordered by joining date: the last other active member joined most recently.
		newest: roommates.at(-1),
	};
}

/** Top of the start page while the flat gets going: invite the others, or make the first entry. */
export function StartWelcome({ newest, dismiss }: ReturnType<typeof useStartWelcome>) {
	const t = useTranslations('home.welcome');
	const { wg } = useWg();
	const baseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	return (
		<div className="relative flex min-w-0 flex-col gap-5 pt-1">
			<div className="relative z-1 flex w-[max(62%,11rem)] max-w-full flex-col gap-1.5">
				<p className="text-3xl font-cut text-balance">{newest ? t('title') : t('titleAlone')}</p>
				<p className="text-body font-medium text-pretty">
					{newest ? t('descriptionRoommateIn', { name: newest.name }) : t('descriptionAlone')}
				</p>
			</div>
			<ThingPhoto
				thing="keys"
				box={176}
				className="stage-photo absolute -top-2 -right-4 max-w-[46%] object-top"
			/>
			{newest ? (
				<div className="flex flex-wrap gap-2">
					<Link href={`${baseHref}/expenses?new=1`} className={buttonVariants({ size: 'lg' })}>
						{t('addExpense')}
					</Link>
					<Button variant="ghost" size="lg" className="px-4" onClick={dismiss}>
						{t('dismiss')}
					</Button>
				</div>
			) : (
				<InviteCard onLater={dismiss} />
			)}
		</div>
	);
}

const STEPS = {
	chore: { path: 'chores', thing: 'spray' },
	shopping: { path: 'shopping', thing: 'tote' },
	expense: { path: 'expenses?new=1', thing: 'receipt' },
} as const;

type Step = keyof typeof STEPS;

/** What an empty flat can start with: two large cards, without what the stage above already offers. */
export function FirstSteps({
	wgBaseHref,
	onStage,
}: {
	wgBaseHref: string;
	onStage: Step | 'invite';
}) {
	const t = useTranslations('home.firstSteps');
	const steps = (Object.keys(STEPS) as Step[]).filter((step) => step !== onStage).slice(0, 2);
	return (
		<section aria-labelledby="first-steps-heading" className="@container flex flex-col gap-4">
			<SectionHead id="first-steps-heading">{t('heading')}</SectionHead>
			<ul className="grid gap-3 @min-[15rem]:grid-cols-2">
				{steps.map((step) => {
					const { path, thing } = STEPS[step];
					return (
						<li key={step} className="flex">
							<Link
								href={`${wgBaseHref}/${path}`}
								className="flex min-w-0 flex-1 flex-col gap-3 overflow-clip rounded-2xl bg-secondary p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
							>
								<span aria-hidden className="flex h-24 items-center justify-center">
									<ThingPhoto thing={thing} box={100} className="-rotate-6 thing-shadow" />
								</span>
								<span className="flex flex-col gap-0.5">
									<span className="text-body leading-tight font-semibold text-pretty break-words hyphens-auto">
										{t(`${step}.title`)}
									</span>
									<span className="text-meta leading-snug text-pretty text-muted-foreground break-words hyphens-auto">
										{t(`${step}.detail`)}
									</span>
								</span>
							</Link>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
