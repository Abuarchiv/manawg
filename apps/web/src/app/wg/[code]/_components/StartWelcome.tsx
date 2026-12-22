'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { Stage } from '@/components/wg/Stage';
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
		// The button disappears shortly: move focus to the next heading first.
		document.getElementById('week-heading')?.focus({ preventScroll: true });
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
			<div className="flex w-[62%] flex-col gap-1.5">
				<p className="text-3xl font-extrabold text-balance hyphens-auto">
					{newest ? t('title') : t('titleAlone')}
				</p>
				<p className="text-body font-medium text-pretty">
					{newest ? t('descriptionRoommateIn', { name: newest.name }) : t('descriptionAlone')}
				</p>
			</div>
			<ThingPhoto thing="keys" box={176} className="stage-photo absolute top-0 right-[-0.5rem]" />
			{newest ? (
				<div className="flex flex-wrap gap-2">
					<Link href={`${baseHref}/expenses?new=1`} className={buttonVariants({ size: 'lg' })}>
						{t('addExpense')}
					</Link>
					<Button variant="ghost" size="lg" onClick={dismiss} aria-label={t('dismiss')}>
						{t('later')}
					</Button>
				</div>
			) : (
				<InviteCard onLater={dismiss} />
			)}
		</Stage>
	);
}

const FIRST_STEPS = [
	{ key: 'chore', thing: 'dishes', path: 'chores' },
	{ key: 'shopping', thing: 'tote', path: 'shopping' },
	{ key: 'expense', thing: 'receipt', path: 'expenses?new=1' },
	{ key: 'post', thing: 'keys', path: 'pinboard' },
] as const;

/** What an empty flat can start with. */
export function FirstSteps({ wgBaseHref }: { wgBaseHref: string }) {
	const t = useTranslations('home.firstSteps');
	return (
		<section aria-labelledby="first-steps-heading" className="flex flex-col gap-2">
			<SectionHead id="first-steps-heading">{t('heading')}</SectionHead>
			<ul className="flex flex-col">
				{FIRST_STEPS.map(({ key, thing, path }) => (
					<li key={key}>
						<Link
							href={`${wgBaseHref}/${path}`}
							className="flex min-h-17 items-center gap-3.5 rounded-xl py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							<ThingTile thing={thing} name="" />
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="text-body font-semibold">{t(`${key}.title`)}</span>
								<span className="text-meta text-muted-foreground">{t(`${key}.detail`)}</span>
							</span>
							<span
								aria-hidden
								className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary"
							>
								<Plus className="size-4.5" />
							</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
