'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { SectionHead } from '@/components/wg/SectionHead';
import { useWg } from '@/components/wg/WgContextProvider';
import {
	type ActivityFilter,
	activityDayRelation,
	activityWindowState,
	filterActivityItems,
} from '@/composition/activity';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import type { Thing } from '@/shared/things';
import { ActivityFilters, FILTER_BUTTON_ID } from './ActivityFilters';
import { FeedRow } from './FeedRow';
import { buildFeed, type FeedDay, type FeedEntry } from './feed-entries';
import { OpenReminders } from './OpenReminders';
import { useActivityFeed } from './use-activity-feed';

const PAGE_SIZE = 80;
const MAX_ITEMS = 320;
/** What stays above the open things: the newest entry and the one after it. */
const FIRST = 2;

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

/** "Heute" and the date. Days are Berlin calendar days, named in the reader's language. */
function DayHead({ date }: { date: string }) {
	const t = useTranslations('activity.page');
	const locale = useLocale() as Locale;
	const relation = activityDayRelation(date);
	const format = (options: Intl.DateTimeFormatOptions) =>
		dateTimeFormat(locale, { ...options, timeZone: 'Europe/Berlin' }).format(
			new Date(`${date}T12:00:00.000Z`),
		);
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
	const message = useMessage();
	const { wg, identity, members } = useWg();
	const wgBaseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	// The server returns the newest N entries; "load more" raises N (see the activity route).
	const [limit, setLimit] = useState(PAGE_SIZE);
	const {
		items,
		reminders,
		loaded,
		loading,
		error,
		reload: reloadActivity,
	} = useActivityFeed({ shareCode: wg.shareCode, memberId: identity.memberId, limit });
	const [kind, setKind] = useState<ActivityFilter['kind']>('all');
	const [query, setQuery] = useState('');
	const [who, setWho] = useState<string | null>(null);

	// The settings link here for one person; reading it during render would differ from the server.
	useEffect(() => setWho(new URLSearchParams(window.location.search).get('who')), []);

	const visibleItems = useMemo(
		() =>
			filterActivityItems(
				who ? items.filter((item) => item.memberId === who) : items,
				{ kind, query, mineOnly: false },
				identity.name,
				identity.memberId,
			),
		[items, who, kind, query, identity.memberId, identity.name],
	);
	const days = useMemo(
		() => buildFeed(visibleItems, items, identity.memberId, message),
		[visibleItems, items, identity.memberId, message],
	);

	const hasActiveFilter = kind !== 'all' || who !== null || query.trim().length > 0;
	const windowState = activityWindowState(items.length, limit, MAX_ITEMS);
	const now = Date.now();

	// The button goes away once everything is there; the keyboard stays at the end of the list.
	const endRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (limit > PAGE_SIZE && !windowState.canLoadMore && document.activeElement === document.body)
			endRef.current?.focus({ preventScroll: true });
	}, [limit, windowState.canLoadMore]);

	function resetFilters(): void {
		setKind('all');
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

			{error && (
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
					kind={kind}
					onKind={setKind}
					query={query}
					onQuery={setQuery}
					count={visibleItems.length}
					active={hasActiveFilter}
				/>
			)}

			{loaded && (
				<>
					{days.map((day, index) => {
						const open = index === 0 && !hasActiveFilter && (reminders ?? []).length > 0;
						const later = open ? day.entries.slice(FIRST) : [];
						return (
							<section key={day.date} className="flex flex-col gap-1.5">
								<DayHead date={day.date} />
								{rows(day, open ? day.entries.slice(0, FIRST) : day.entries)}
								{open && <OpenReminders reminders={reminders ?? []} baseHref={wgBaseHref} />}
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
						{items.length > 0 && hasActiveFilter && windowState.windowFull && (
							<p className="pb-5 text-meta text-muted-foreground">
								{t('filteredWithin', { count: String(items.length) })}
							</p>
						)}
						{windowState.canLoadMore && (
							<Button
								type="button"
								variant="secondary"
								size="lg"
								className="w-full"
								aria-disabled={loading}
								onClick={() => !loading && setLimit((current) => current + PAGE_SIZE)}
							>
								{t('loadOlder')}
							</Button>
						)}
						{items.length > 0 && !hasActiveFilter && !windowState.windowFull && (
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
