'use client';

import { ChevronRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { Stage } from '@/components/wg/Stage';
import { useWg } from '@/components/wg/WgContextProvider';
import posthog from '@/shared/lib/analytics';
import type { Thing } from '@/shared/things';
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
		<Stage className="gap-5 pt-3">
			<div className="relative z-1 flex w-[max(62%,11rem)] max-w-full flex-col gap-1.5">
				<p className="text-3xl font-extrabold text-balance">
					{newest ? t('title') : t('titleAlone')}
				</p>
				<p className="text-body font-medium text-pretty">
					{newest ? t('descriptionRoommateIn', { name: newest.name }) : t('descriptionAlone')}
				</p>
			</div>
			<ThingPhoto
				thing="keys"
				box={176}
				className="stage-photo absolute top-0 -right-4 max-w-[46%] object-top"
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
		</Stage>
	);
}

type Step = 'chore' | 'shopping' | 'expense' | 'post' | 'invite';

const STEP_PATHS: Record<Step, string> = {
	chore: 'chores',
	shopping: 'shopping',
	expense: 'expenses?new=1',
	post: 'pinboard?kind=info',
	invite: 'settings#access',
};
const STEP_THINGS: Partial<Record<Step, Thing>> = {
	chore: 'spray',
	shopping: 'tote',
	expense: 'receipt',
};

function StepPicture({ step }: { step: Step }) {
	const { identity } = useWg();
	const thing = STEP_THINGS[step];
	if (thing) return <ThingTile thing={thing} tinted />;
	if (step === 'post')
		return (
			<span
				aria-hidden
				className="flex size-[52px] shrink-0 items-center justify-center rounded-lg bg-post-note"
			>
				<span className="story-note flex h-[32px] w-[36px] -rotate-6 flex-col justify-center gap-[4px] px-[6px] shadow-sm [--tape:18px]">
					<span className="h-[2px] rounded-full bg-[#17181a]" />
					<span className="h-[2px] w-2/3 rounded-full bg-[#17181a]" />
				</span>
			</span>
		);
	return (
		<span aria-hidden className="relative flex size-[52px] shrink-0">
			<MemberAvatar name={identity.name} size={34} className="absolute top-0 left-0" />
			<span className="absolute right-0 bottom-0 flex size-[34px] items-center justify-center rounded-full bg-yellow text-on-yellow ring-2 ring-background">
				<Plus className="size-[20px]" strokeWidth={2.4} />
			</span>
		</span>
	);
}

const STEPS: Step[] = ['chore', 'shopping', 'expense', 'post', 'invite'];
/** Without anyone to share with, inviting comes before everything else. */
const STEPS_ALONE: Step[] = ['invite', 'chore', 'shopping', 'expense', 'post'];

/** What an empty flat can start with, without the step the stage above already offers. */
export function FirstSteps({
	wgBaseHref,
	alone,
	onStage,
}: {
	wgBaseHref: string;
	alone: boolean;
	onStage: Step;
}) {
	const t = useTranslations('home.firstSteps');
	const steps = (alone ? STEPS_ALONE : STEPS).filter((step) => step !== onStage);
	return (
		<section aria-labelledby="first-steps-heading" className="flex flex-col gap-2">
			<SectionHead id="first-steps-heading">{t('heading')}</SectionHead>
			<ul className="flex flex-col">
				{steps.map((step) => (
					<li key={step}>
						<Link
							href={`${wgBaseHref}/${STEP_PATHS[step]}`}
							className="flex min-h-17 items-center gap-3.5 rounded-xl py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							<StepPicture step={step} />
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="text-body font-semibold">{t(`${step}.title`)}</span>
								<span className="text-meta text-pretty text-muted-foreground">
									{t(`${step}.detail`)}
								</span>
							</span>
							<ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
