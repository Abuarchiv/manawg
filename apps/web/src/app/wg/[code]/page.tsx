'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { StageSheet } from '@/components/wg/Stage';
import { useWg } from '@/components/wg/WgContextProvider';
import { tellActivity } from '@/composition/stories';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { FeedPost } from './_components/FeedPost';
import { ForYouSection } from './_components/ForYouSection';
import { pickLead } from './_components/pick-lead';
import { ShoppingStrip } from './_components/ShoppingStrip';
import { StartSkeleton } from './_components/StartSkeleton';
import { FailedStage } from './_components/StartStage';
import { FirstSteps, StartWelcome, useStartWelcome } from './_components/StartWelcome';
import { StoryTray } from './_components/StoryTray';
import { WeekSection } from './_components/WeekSection';
import { WgFeed } from './_components/WgFeed';
import { useHomeChoreCompletion } from './_hooks/use-home-chore-completion';
import { useHomeData } from './_hooks/use-home-data';
import { useHomeView } from './_hooks/use-home-view';
import { useLastSeen } from './_hooks/use-last-seen';
import { useReplies } from './_hooks/use-replies';

const PushPrimingPrompt = dynamic(
	() => import('@/components/app/PushPrimingPrompt').then((m) => m.PushPrimingPrompt),
	{ ssr: false },
);

export default function WgHomePage() {
	const t = useTranslations('home.page');
	const { wg, identity, members } = useWg();
	const wgBaseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	const home = useHomeData(wg.shareCode, identity);
	const { data, error, eventRead } = home;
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
		memberId: identity.memberId,
		hiddenOccurrences: completion.hiddenOccurrences,
		queuedOccurrences: completion.queuedOccurrences,
	});

	const told = useMemo(() => tellActivity(data?.activity ?? []), [data?.activity]);
	const lead = pickLead(told, identity.memberId, Date.now());
	const replies = useReplies(told, home.load);
	const doneToday = told.find(
		(story) =>
			story.kind === 'chore' &&
			story.memberId === identity.memberId &&
			calendarDayDistance(story.timestamp, Date.now()) === 0,
	)?.subjects[0];

	// Entries do not make the WG complete: until a second person lives in it, the invitation
	// stays at the top (until dismissed) instead of vanishing with the first expense.
	const stillAlone = Boolean(data) && members.filter((member) => member.active).length < 2;
	const welcome = useStartWelcome();
	const showsWelcome = (view.isNewWg || stillAlone) && welcome.visible;

	const week = (
		<WeekSection
			wgBaseHref={wgBaseHref}
			agenda={view.weekAgenda}
			todayKey={home.berlinTodayKey}
			online={home.online}
			events={{
				loading: eventRead.isLoading,
				loaded: Boolean(eventRead.data),
				failed: Boolean(eventRead.error),
				retry: () => void eventRead.refresh(),
			}}
			choresLoaded={Boolean(data)}
		/>
	);
	const frame = 'mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col';

	if (!data) {
		if (!error) return <StartSkeleton />;
		return (
			<div className={frame}>
				<FailedStage message={error} busy={home.loading} onRetry={() => void home.load()} />
				<StageSheet>{view.weekAgenda.upcoming.length > 0 && week}</StageSheet>
			</div>
		);
	}

	return (
		<div className={frame}>
			<ForYouSection
				items={view.forYouItems}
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
						invites={stillAlone || view.isNewWg}
					/>
				}
				lead={lead && <FeedPost stories={[lead]} replies={replies} lead />}
				{...(showsWelcome ? { stage: <StartWelcome {...welcome} /> } : {})}
			>
				{/* Offline with data on screen: the offline bar already says so. */}
				{error && home.online && (
					<LoadErrorBanner
						message={t('staleData', { error })}
						onRetry={() => void home.load()}
						busy={home.loading}
						retryLabel={t('reload')}
					/>
				)}
				{view.isNewWg ? (
					<FirstSteps
						wgBaseHref={wgBaseHref}
						// The welcome leads with the invitation or the first expense; without it the stage
						// asks for the cleaning rota.
						onStage={showsWelcome ? (stillAlone ? 'invite' : 'expense') : 'chore'}
					/>
				) : (
					<>
						{week}
						<ShoppingStrip
							wgBaseHref={wgBaseHref}
							count={data.openShoppingCount}
							items={data.openShoppingTop}
						/>
						<WgFeed
							wgBaseHref={wgBaseHref}
							told={told.filter((story) => story !== lead)}
							lastSeen={lastSeen}
							replies={replies}
						/>
					</>
				)}
				<PushPrimingPrompt code={wg.shareCode} memberId={identity.memberId} />
			</ForYouSection>
		</div>
	);
}
