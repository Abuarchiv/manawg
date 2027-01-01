'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Fold } from '@/components/wg/Fold';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { QuietCard } from '@/components/wg/QuietCard';
import { useWg } from '@/components/wg/WgContextProvider';
import { activityDayRelation, activityWindowState } from '@/composition/activity';
import { dayKeyOf } from '@/core/utils/flat-day';
import { formatShortDateRange } from '@/core/utils/time';
import { weekStartOf } from '@/core/utils/week-start';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { usePageMemory } from '@/shared/lib/use-page-memory';
import { ActivityFilters, FILTER_BUTTON_ID } from './ActivityFilters';
import { FeedRow } from './FeedRow';
import { type AreaFilter, areaOf } from './feed-areas';
import { buildFeed, type FeedDay, recentAndWeeks } from './feed-entries';
import { useActivityFeed } from './use-activity-feed';

const PAGE_SIZE = 80;
const MAX_ITEMS = 320;

/** So few older entries stay in sight. */
const ALWAYS_SHOWN = 3;

const countEntries = (days: readonly FeedDay[]) =>
	days.reduce((sum, day) => sum + day.entries.length, 0);

/** The year as a part of the date, for a day (`YYYY-MM-DD`) of another year. */
const yearUnlessThis = (day: string, timeZone: string) =>
	day.slice(0, 4) === dayKeyOf(new Date(), timeZone).slice(0, 4)
		? undefined
		: ({ year: 'numeric' } as const);

/** "Heute" and the date; a day within a week is a smaller heading. */
function DayHead({ date, as: Heading = 'h2' }: { date: string; as?: 'h2' | 'h3' }) {
	const { wg } = useWg();
	const t = useTranslations('activity.page');
	const locale = useLocale() as Locale;
	const relation = activityDayRelation(date, wg.timeZone);
	const year = !relation && yearUnlessThis(date, wg.timeZone);
	const format = (options: Intl.DateTimeFormatOptions) =>
		dateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(date));
	return (
		<Heading className="flex flex-wrap items-baseline justify-between gap-x-3">
			<span className="inline-block first-letter:uppercase">
				{relation ? t(relation) : format({ weekday: 'long' })}
			</span>{' '}
			<span className="inline-block text-meta font-normal tracking-normal text-muted-foreground first-letter:uppercase">
				{format({
					...(relation && { weekday: 'long' }),
					...year,
					day: 'numeric',
					month: 'long',
				})}
			</span>
		</Heading>
	);
}

export default function ActivityPage() {
	const t = useTranslations('activity.page');
	const tFeed = useTranslations('activity.feed');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { wg, identity, members } = useWg();
	const wgBaseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	// Whoever goes to an entry and comes back finds the list as it was.
	const [area, setArea] = usePageMemory<AreaFilter | null>('activityArea', null);
	const [query, setQuery] = usePageMemory('activityQuery', '');
	const [who, setWho] = usePageMemory<string | null>('activityWho', null);
	const [openWeeks, setOpenWeeks] = usePageMemory<string[]>('activityWeeks', []);
	// The server returns the newest N entries; "load more" raises N (see the activity route).
	const [shownLimit, setShownLimit] = usePageMemory('activityLimit', PAGE_SIZE);
	const hasActiveFilter = area !== null || who !== null || query.trim().length > 0;
	// Whoever searches wants to see every match at once, also the older ones.
	const limit = hasActiveFilter ? MAX_ITEMS : shownLimit;
	const {
		items,
		loaded,
		complete,
		failed,
		loading,
		error,
		reload: reloadActivity,
	} = useActivityFeed({ shareCode: wg.shareCode, memberId: identity.memberId, limit });

	// The settings link here for one person; reading it during render would differ from the server.
	useEffect(() => {
		if (window.history.state?.activityWho === undefined)
			setWho(new URLSearchParams(window.location.search).get('who'));
	}, [setWho]);

	const chosen = items.filter(
		(item) => (!who || item.memberId === who) && (!area || (areaOf(item) ?? 'flat') === area),
	);
	const days = buildFeed(
		chosen,
		items,
		identity.memberId,
		{ locale, render, timeZone: wg.timeZone },
		query,
	);

	const { recent, weeks } = hasActiveFilter
		? { recent: days, weeks: [] }
		: recentAndWeeks(days, weekStartOf(wg));
	const olderCount = countEntries(weeks.flatMap((week) => week.days));
	const windowState = activityWindowState(items.length, limit, MAX_ITEMS);
	const pending = !complete && !failed;
	// Nobody knows where the feed begins before the older rows are here.
	const mayHaveMore = !complete || windowState.canLoadMore;
	const oldest = items.at(-1);

	// The button goes away once everything is there; the keyboard stays at the end of the list.
	const endRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (shownLimit > PAGE_SIZE && !mayHaveMore && document.activeElement === document.body)
			endRef.current?.focus({ preventScroll: true });
	}, [shownLimit, mayHaveMore]);

	function resetFilters(): void {
		setArea(null);
		setQuery('');
		setWho(null);
		// The button disappears with the empty state; the keyboard goes on where filters are chosen.
		document.getElementById(FILTER_BUTTON_ID)?.focus({ preventScroll: true });
	}

	const section = (day: FeedDay, as?: 'h3') => (
		<section key={day.date} className="flex flex-col gap-1.5">
			<DayHead date={day.date} {...(as && { as })} />
			<ul aria-label={tFeed('history')}>
				{day.entries.map((entry) => (
					<FeedRow
						key={entry.item.id}
						entry={entry}
						memberId={identity.memberId}
						baseHref={wgBaseHref}
					/>
				))}
			</ul>
		</section>
	);

	return (
		<div
			data-household-content
			className="mx-auto flex w-full min-w-0 flex-col gap-6 px-5 pt-2 pb-4"
		>
			<h1 className="sr-only">{t('heading')}</h1>

			{/* A failed request for older rows speaks up where they are missing, at the end. */}
			{error && (complete || !loaded) && (
				<LoadErrorBanner
					message={error}
					onRetry={() => reloadActivity()}
					busy={loading}
					retryLabel={t('reload')}
				/>
			)}

			{loaded && items.length > 0 && (
				<ActivityFilters
					people={members.filter((member) => member.active || member.id === who)}
					who={who}
					onWho={setWho}
					area={area}
					onArea={setArea}
					query={query}
					onQuery={setQuery}
					count={countEntries(days)}
					active={hasActiveFilter}
				/>
			)}

			{loaded && (
				<>
					{recent.map((day) => section(day))}
					{weeks.length > 0 && (
						<div className="flex flex-col gap-1">
							{weeks.map((week, index) => (
								<Fold
									key={week.from}
									title={formatShortDateRange(
										`${week.from}T12:00:00Z`,
										`${week.to}T12:00:00Z`,
										'UTC',
										locale,
										Boolean(yearUnlessThis(week.to, wg.timeZone)),
									)}
									// The last week may go on in what is not loaded, so it has no number.
									aside={
										!((mayHaveMore || windowState.windowFull) && index === weeks.length - 1) &&
										t('visibleCount', { count: countEntries(week.days) })
									}
									folds={olderCount > ALWAYS_SHOWN}
									open={openWeeks.includes(week.from) || undefined}
									onOpenChange={(open) =>
										setOpenWeeks(
											open
												? [...openWeeks, week.from]
												: openWeeks.filter((from) => from !== week.from),
										)
									}
								>
									<div className="flex flex-col gap-5 pb-4">
										{week.days.map((day) => section(day, 'h3'))}
									</div>
								</Fold>
							))}
						</div>
					)}
					{days.length === 0 &&
						(hasActiveFilter && pending ? null : hasActiveFilter ? (
							<QuietCard
								as="p"
								thing="box"
								title={t('noMatch')}
								action={
									<Button type="button" className="min-h-11" onClick={resetFilters}>
										{t('resetFilters')}
									</Button>
								}
							/>
						) : (
							<QuietCard as="p" thing="sofa" title={tFeed('emptyTitle')}>
								{tFeed('emptyDescription')}
							</QuietCard>
						))}
					<div ref={endRef} tabIndex={-1} className="text-center outline-none empty:hidden">
						{oldest && hasActiveFilter && (mayHaveMore || windowState.windowFull) && (
							<p className="pb-5 text-meta text-muted-foreground">
								{t('filteredWithin', {
									date: dateTimeFormat(locale, {
										day: 'numeric',
										month: 'long',
										...yearUnlessThis(
											dayKeyOf(new Date(oldest.timestamp), wg.timeZone),
											wg.timeZone,
										),
										timeZone: wg.timeZone,
									}).format(new Date(oldest.timestamp)),
								})}
							</p>
						)}
						{mayHaveMore && (
							<>
								<p role="alert" className="pb-4 text-body font-semibold text-balance empty:hidden">
									{failed && t('olderFailed')}
								</p>
								<Button
									type="button"
									variant="secondary"
									size="lg"
									className="w-full"
									aria-disabled={pending}
									onClick={() => {
										if (pending) return;
										if (failed) reloadActivity();
										else setShownLimit(shownLimit + PAGE_SIZE);
									}}
								>
									{pending && <Spinner aria-hidden />}
									{pending ? render({ key: 'common.loading' }) : t(failed ? 'retry' : 'loadOlder')}
								</Button>
							</>
						)}
						{oldest && !hasActiveFilter && !mayHaveMore && !windowState.windowFull && (
							<p className="text-meta text-muted-foreground">{t('start')}</p>
						)}
					</div>
				</>
			)}

			{!loaded && loading && (
				<div role="status" aria-label={t('loadingLabel')} className="flex flex-col gap-3">
					<div className="flex gap-2.5">
						<Skeleton className="h-11 flex-1 rounded-full" />
						<Skeleton className="h-11 w-26 rounded-full" />
					</div>
					<Skeleton className="mt-4 h-7 w-28" />
					{[0, 1, 2, 3, 4].map((row) => (
						<div key={row} className="flex items-center gap-3 py-2">
							<Skeleton className="size-9 shrink-0 rounded-full" />
							<div className="grid flex-1 gap-2">
								<Skeleton className="h-4 w-4/5" />
								<Skeleton className="h-3 w-2/5" />
							</div>
							<Skeleton className="size-14 shrink-0 rounded-2xl" />
						</div>
					))}
				</div>
			)}
			{!loaded && !loading && !error && (
				<QuietCard
					as="p"
					thing="box"
					title={t('notLoaded')}
					action={
						<Button type="button" className="min-h-11" onClick={() => reloadActivity()}>
							{t('reload')}
						</Button>
					}
				/>
			)}
		</div>
	);
}
