'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { SectionHead } from '@/components/wg/SectionHead';
import { useWg } from '@/components/wg/WgContextProvider';
import { activityDayRelation, activityWindowState } from '@/composition/activity';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import type { Thing } from '@/shared/things';
import { ActivityFilters, FILTER_BUTTON_ID } from './ActivityFilters';
import { FeedRow } from './FeedRow';
import { type AreaFilter, areaOf } from './feed-areas';
import { buildFeed, entriesAboveOpen, type FeedDay, type FeedEntry } from './feed-entries';
import { OpenReminders } from './OpenReminders';
import { useActivityFeed } from './use-activity-feed';

const PAGE_SIZE = 80;
const MAX_ITEMS = 320;

function Nothing({
	thing,
	title,
	children,
}: {
	thing: Thing;
	title: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-balance">
			<ThingPhoto thing={thing} box={176} className="thing-shadow mb-2" />
			<p className="text-xl font-bold">{title}</p>
			{children}
		</div>
	);
}

/** Days are Berlin calendar days, named in the reader's language. */
const berlinDay = (locale: Locale, date: string, options: Intl.DateTimeFormatOptions) =>
	dateTimeFormat(locale, { ...options, timeZone: 'Europe/Berlin' }).format(new Date(date));

/** "Heute" and the date. */
function DayHead({ date }: { date: string }) {
	const t = useTranslations('activity.page');
	const locale = useLocale() as Locale;
	const relation = activityDayRelation(date);
	const format = (options: Intl.DateTimeFormatOptions) =>
		berlinDay(locale, `${date}T12:00:00.000Z`, options);
	return (
		<h2 className="flex flex-wrap items-baseline justify-between gap-x-3">
			<span className="inline-block text-[1.625rem] leading-8 font-bold tracking-[-0.04em] first-letter:uppercase">
				{relation ? t(relation) : format({ weekday: 'long' })}
			</span>{' '}
			<span className="inline-block text-meta font-normal tracking-normal text-muted-foreground first-letter:uppercase">
				{format({ ...(relation && { weekday: 'long' }), day: 'numeric', month: 'long' })}
			</span>
		</h2>
	);
}

export default function ActivityPage() {
	const t = useTranslations('activity.page');
	const tFeed = useTranslations('activity.feed');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { wg, identity, members } = useWg();
	const wgBaseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	// The server returns the newest N entries; "load more" raises N (see the activity route).
	const [limit, setLimit] = useState(PAGE_SIZE);
	const {
		items,
		reminders,
		loaded,
		complete,
		failed,
		loading,
		error,
		reload: reloadActivity,
	} = useActivityFeed({ shareCode: wg.shareCode, memberId: identity.memberId, limit });
	const [area, setArea] = useState<AreaFilter | null>(null);
	const [query, setQuery] = useState('');
	const [who, setWho] = useState<string | null>(null);

	// The settings link here for one person; reading it during render would differ from the server.
	useEffect(() => setWho(new URLSearchParams(window.location.search).get('who')), []);

	const chosen = items.filter(
		(item) => (!who || item.memberId === who) && (!area || (areaOf(item) ?? 'flat') === area),
	);
	const days = buildFeed(chosen, items, identity.memberId, { locale, render }, query);
	// What the two newest days show needs no reminder there. Further down the page a post is history,
	// and what is still open deserves to be named at the top.
	const shown = new Set(
		days
			.slice(0, 2)
			.flatMap((day) =>
				day.entries.flatMap(({ item, area, steps }) =>
					steps || area === 'pinboard' ? (item.href ?? []) : [],
				),
			),
	);

	const hasActiveFilter = area !== null || who !== null || query.trim().length > 0;
	const windowState = activityWindowState(items.length, limit, MAX_ITEMS);
	const pending = !complete && !failed;
	// Nobody knows where the feed begins before the older rows are here.
	const mayHaveMore = !complete || windowState.canLoadMore;
	const oldest = items.at(-1);
	const now = Date.now();

	// The button goes away once everything is there; the keyboard stays at the end of the list.
	const endRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (limit > PAGE_SIZE && !mayHaveMore && document.activeElement === document.body)
			endRef.current?.focus({ preventScroll: true });
	}, [limit, mayHaveMore]);

	function resetFilters(): void {
		setArea(null);
		setQuery('');
		setWho(null);
		// The button disappears with the empty state; the keyboard goes on where filters are chosen.
		document.getElementById(FILTER_BUTTON_ID)?.focus({ preventScroll: true });
	}

	const rows = (day: FeedDay, entries: FeedEntry[]) => (
		<ul aria-label={tFeed('history')}>
			{entries.map((entry) => (
				<FeedRow
					key={entry.item.id}
					entry={entry}
					memberId={identity.memberId}
					baseHref={wgBaseHref}
					now={now}
					today={activityDayRelation(day.date) === 'today'}
				/>
			))}
		</ul>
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
					count={days.reduce((sum, day) => sum + day.entries.length, 0)}
					active={hasActiveFilter}
				/>
			)}

			{loaded && (
				<>
					{days.map((day, index) => {
						const open =
							index === 0 && !hasActiveFilter
								? (reminders ?? []).filter(({ href }) => !shown.has(href))
								: [];
						const above = open.length > 0 ? entriesAboveOpen(day.entries) : day.entries.length;
						const later = day.entries.slice(above);
						return (
							<section key={day.date} className="flex flex-col gap-1.5">
								<DayHead date={day.date} />
								{rows(day, day.entries.slice(0, above))}
								{open.length > 0 && <OpenReminders reminders={open} baseHref={wgBaseHref} />}
								{later.length > 0 && (
									<>
										<SectionHead>{t('earlier')}</SectionHead>
										{rows(day, later)}
									</>
								)}
							</section>
						);
					})}
					{days.length === 0 &&
						(hasActiveFilter ? (
							<Nothing thing="box" title={t('noMatch')}>
								<Button type="button" className="mt-2 min-h-11" onClick={resetFilters}>
									{t('resetFilters')}
								</Button>
							</Nothing>
						) : (
							<Nothing thing="sofa" title={tFeed('emptyTitle')}>
								<p className="text-sm text-muted-foreground">{tFeed('emptyDescription')}</p>
							</Nothing>
						))}
					<div ref={endRef} tabIndex={-1} className="text-center outline-none empty:hidden">
						{oldest && hasActiveFilter && (mayHaveMore || windowState.windowFull) && (
							<p className="pb-5 text-meta text-muted-foreground">
								{t('filteredWithin', {
									date: berlinDay(locale, oldest.timestamp, { day: 'numeric', month: 'long' }),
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
										else setLimit((current) => current + PAGE_SIZE);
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
						<Skeleton className="h-12 flex-1 rounded-full" />
						<Skeleton className="h-12 w-26 rounded-full" />
					</div>
					<Skeleton className="mt-4 h-7 w-28" />
					<Skeleton className="h-[169px] rounded-3xl" />
					{[0, 1, 2, 3, 4].map((row) => (
						<div key={row} className="flex items-center gap-3 py-2">
							<Skeleton className="size-11 shrink-0 rounded-full" />
							<div className="grid flex-1 gap-2">
								<Skeleton className="h-4 w-4/5" />
								<Skeleton className="h-3 w-2/5" />
							</div>
							<Skeleton className="size-[72px] shrink-0 rounded-2xl" />
						</div>
					))}
				</div>
			)}
			{!loaded && !loading && !error && (
				<Nothing thing="box" title={t('notLoaded')}>
					<Button type="button" className="mt-2 min-h-11" onClick={() => reloadActivity()}>
						{t('reload')}
					</Button>
				</Nothing>
			)}
		</div>
	);
}
