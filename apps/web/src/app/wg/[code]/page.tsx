'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { useWg } from '@/components/wg/WgContextProvider';
import { pickLead, tellActivity } from '@/composition/stories';
import { FeedPost } from './_components/FeedPost';
import { ForYouSection } from './_components/ForYouSection';
import { ShoppingStrip } from './_components/ShoppingStrip';
import { FirstSteps, StartWelcome, useStartWelcome } from './_components/StartWelcome';
import { StoryTray } from './_components/StoryTray';
import { WeekSection } from './_components/WeekSection';
import { WgFeed } from './_components/WgFeed';
import { useHomeChoreCompletion } from './_hooks/use-home-chore-completion';
import { useHomeData } from './_hooks/use-home-data';
import { useHomeView } from './_hooks/use-home-view';
import { useLastSeen } from './_hooks/use-last-seen';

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
	const completion = useHomeChoreCompletion({ wg, identity, members, reload: home.load });
	const lastSeen = useLastSeen(wg.id, identity.memberId, data?.generatedAt);
	const view = useHomeView({
		data,
		eventOccurrences: home.eventOccurrences,
		agendaNow: home.agendaNow,
		shareCode: wg.shareCode,
		memberId: identity.memberId,
		hiddenOccurrences: completion.hiddenOccurrences,
	});

	const told = useMemo(() => tellActivity(data?.activity ?? []), [data?.activity]);
	const lead = pickLead(told, identity.memberId, Date.now());

	// Entries do not make the WG complete: until a second person lives in it, the invitation
	// stays at the top (until dismissed) instead of vanishing with the first expense.
	const stillAlone = Boolean(data) && members.filter((member) => member.active).length < 2;
	const welcome = useStartWelcome();
	const showsWelcome = (view.isNewWg || stillAlone) && welcome.visible;

	return (
		<div className="mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col">
			<ForYouSection
				items={view.forYouItems}
				loaded={Boolean(data)}
				failed={Boolean(error)}
				completion={completion}
				lead={
					data && (
						<>
							<StoryTray activity={data.activity} />
							{lead && <FeedPost stories={[lead]} lead />}
						</>
					)
				}
				{...(showsWelcome ? { stage: <StartWelcome {...welcome} /> } : {})}
			>
				{/* Offline with data on screen: the offline bar already says so. */}
				{error && !(data && !home.online) && (
					<LoadErrorBanner
						message={data ? t('staleData', { error }) : error}
						onRetry={() => void home.load()}
						busy={home.loading}
						retryLabel={t('reload')}
					/>
				)}
				{view.isNewWg && <FirstSteps wgBaseHref={wgBaseHref} />}
				{!view.isNewWg && (
					<>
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
							choresFailed={Boolean(error)}
						/>
						<ShoppingStrip
							wgBaseHref={wgBaseHref}
							count={data?.openShoppingCount ?? 0}
							items={data?.openShoppingTop ?? []}
						/>
						<WgFeed
							wgBaseHref={wgBaseHref}
							told={data ? told.filter((story) => story !== lead) : undefined}
							failed={Boolean(error)}
							lastSeen={lastSeen}
						/>
					</>
				)}
				<PushPrimingPrompt code={wg.shareCode} memberId={identity.memberId} />
			</ForYouSection>
		</div>
	);
}
