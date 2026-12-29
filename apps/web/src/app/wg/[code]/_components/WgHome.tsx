'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { useWg } from '@/components/wg/WgContextProvider';
import { tellActivity } from '@/composition/stories';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { whenOnline } from '@/shared/lib/when-online';
import { useHomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { useHomeData } from '../_hooks/use-home-data';
import { useHomeView } from '../_hooks/use-home-view';
import { useLastSeen } from '../_hooks/use-last-seen';
import { useReplies } from '../_hooks/use-replies';
import { ForYouSection } from './ForYouSection';
import { StartSkeleton } from './StartSkeleton';
import { FailedStage } from './StartStage';
import { type FirstStep, FirstSteps, StartWelcome, useStartWelcome } from './StartWelcome';
import { StoryTray } from './StoryTray';
import { WgFeed } from './WgFeed';

const PushPrimingPrompt = dynamic(
	whenOnline(() => import('@/components/app/PushPrimingPrompt').then((m) => m.PushPrimingPrompt)),
	{ ssr: false },
);

export function WgHome() {
	const t = useTranslations('home.page');
	const tEvents = useTranslations('events');
	const { wg, identity, members } = useWg();
	const wgBaseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	const home = useHomeData(wg, identity);
	const { data, error } = home;
	const completion = useHomeChoreCompletion({
		wg,
		identity,
		members,
		readAt: data?.generatedAt,
		reload: home.load,
	});
	const lastSeen = useLastSeen(wg.id, identity.memberId, data?.generatedAt);
	const view = useHomeView({
		data,
		eventOccurrences: home.eventOccurrences,
		agendaNow: home.agendaNow,
		shareCode: wg.shareCode,
		timeZone: wg.timeZone,
		memberId: identity.memberId,
		hiddenOccurrences: completion.hiddenOccurrences,
		queuedOccurrences: completion.queuedOccurrences,
	});

	const told = useMemo(
		() => tellActivity(data?.activity ?? [], wg.timeZone),
		[data?.activity, wg.timeZone],
	);
	const replies = useReplies(told, home.load);
	const doneToday = told.find(
		(story) =>
			story.kind === 'chore' &&
			story.memberId === identity.memberId &&
			calendarDayDistance(story.timestamp, Date.now(), wg.timeZone) === 0,
	)?.subjects[0];

	// Entries do not make the WG complete: until a second person lives in it, the invitation
	// stays at the top (until dismissed) instead of vanishing with the first expense.
	const stillAlone = Boolean(data) && members.filter((member) => member.active).length < 2;
	const welcome = useStartWelcome();
	const showsWelcome = (view.isNewWg || stillAlone) && welcome.visible;

	// The stage above already asks for one of them: the welcome for the invitation or the first
	// expense, without it for the cleaning rota.
	const onStage = showsWelcome ? (stillAlone ? 'invite' : 'expense') : 'chore';
	const started = {
		chore: view.hasPlan,
		shopping: data?.setup.hasShoppingItem,
		expense: data?.setup.hasExpense,
		wifi: data?.setup.hasAnnouncement,
	};
	const steps = (['wifi', 'chore', 'shopping', 'expense'] satisfies FirstStep[]).filter(
		(step) => !started[step] && step !== onStage,
	);

	const frame = 'mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col';

	if (!data) {
		if (!error) return <StartSkeleton />;
		return (
			<div className={frame}>
				<FailedStage message={error} busy={home.loading} onRetry={() => void home.load()} />
			</div>
		);
	}

	// With a chore of their own, "tell me when it is my turn" is worth asking before the feed.
	const pushFirst = !showsWelcome && Boolean(view.nextOwnChore ?? view.waitingChore);
	const pushPriming = <PushPrimingPrompt code={wg.shareCode} memberId={identity.memberId} />;

	return (
		<div className={frame}>
			<ForYouSection
				items={[...view.forYouItems, ...view.nextEvents]}
				nextOwnChore={view.nextOwnChore}
				waitingChore={view.waitingChore}
				hasPlan={view.hasPlan}
				choresHref={`${wgBaseHref}/chores`}
				completion={completion}
				doneToday={doneToday}
				tray={
					<StoryTray
						activity={data.activity}
						replies={replies}
						// Alone, the welcome or the row below already asks for the first flatmate.
						invites={view.isNewWg && !stillAlone}
					/>
				}
				{...(showsWelcome ? { stage: <StartWelcome {...welcome} /> } : {})}
			>
				{pushFirst && pushPriming}
				{/* Offline with data on screen: the offline bar already says so. */}
				{error && home.online && (
					<LoadErrorBanner
						message={t('staleData', { error })}
						onRetry={() => void home.load()}
						busy={home.loading}
						retryLabel={t('reload')}
					/>
				)}
				{!error && home.eventsFailed && home.online && (
					<LoadErrorBanner
						message={tEvents('load.events')}
						onRetry={() => void home.load()}
						busy={home.loading}
						retryLabel={t('reload')}
					/>
				)}
				{stillAlone && !showsWelcome && <SoloInviteRow />}
				{(!view.isNewWg || data.setup.hasAnnouncement) && (
					<WgFeed wgBaseHref={wgBaseHref} told={told} lastSeen={lastSeen} replies={replies} />
				)}
				{(view.isNewWg || told.length === 0) && steps.length > 0 && (
					<FirstSteps wgBaseHref={wgBaseHref} steps={steps} />
				)}
				{!pushFirst && pushPriming}
			</ForYouSection>
		</div>
	);
}
