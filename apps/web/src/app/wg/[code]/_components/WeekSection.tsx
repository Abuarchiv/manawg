'use client';

import { CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { SectionHead } from '@/components/wg/SectionHead';
import { useText } from '@/components/wg/use-text';
import type { WeekAgenda, WeekAgendaItem } from '@/composition/dashboard-insights';
import { TimeZoneNotice } from '@/features/events/components/TimeZoneNotice';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { choreThing, eventThing, thingTone } from '@/shared/things';

const AGENDA_VISIBLE = 12;

/** One day's entry as a small poster: when, what, who, and the thing cut by the lower edge. */
function AgendaCard({
	item,
	todayKey,
	overdue,
}: {
	item: WeekAgendaItem;
	todayKey: string;
	overdue: boolean;
}) {
	const t = useTranslations('home.week');
	const text = useText();
	const locale = useLocale() as Locale;
	const noon = new Date(`${item.dayKey}T12:00:00.000Z`);
	const daysAway = Math.round(
		(noon.getTime() - Date.parse(`${todayKey}T12:00:00.000Z`)) / 86_400_000,
	);
	const day = overdue
		? t('since', {
				day: dateTimeFormat(locale, {
					...(daysAway > -7 ? { weekday: 'long' } : { day: 'numeric', month: 'short' }),
					timeZone: 'Europe/Berlin',
				}).format(noon),
			})
		: daysAway === 0
			? t('today')
			: daysAway === 1
				? t('tomorrow')
				: dateTimeFormat(locale, { weekday: 'long', timeZone: 'Europe/Berlin' }).format(noon);
	const thing = item.kind === 'chore' ? choreThing(item.title) : eventThing(item.title);
	return (
		<li className="w-38 shrink-0 snap-start">
			<Link
				href={item.href}
				className="relative isolate flex h-36 flex-col overflow-hidden rounded-3xl bg-secondary p-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
				style={thing && { background: thingTone(thing) }}
			>
				{/* Spanish writes weekdays small; here the day stands alone. */}
				<span
					className={cn(
						'text-meta font-semibold first-letter:uppercase',
						overdue && 'text-destructive-text',
					)}
				>
					{day}
				</span>
				<span className="mt-0.5 line-clamp-2 text-body leading-tight font-bold break-words hyphens-auto">
					{item.title}
				</span>
				<span className="mt-auto max-w-[52%] line-clamp-2 text-meta leading-tight">
					{text(item.detail)}
				</span>
				<span aria-hidden className="absolute right-0 -bottom-1 -z-1">
					{thing ? (
						<ThingPhoto thing={thing} box={76} className="-rotate-6 thing-shadow" />
					) : (
						<CalendarDays className="mr-4 mb-5 size-9" strokeWidth={1.5} />
					)}
				</span>
			</Link>
		</li>
	);
}

interface WeekSectionProps {
	wgBaseHref: string;
	agenda: WeekAgenda;
	todayKey: string;
	online: boolean;
	events: { loading: boolean; loaded: boolean; failed: boolean; retry: () => void };
	/** Chores come with the start page, events from their own read; one may fail without the other. */
	choresLoaded: boolean;
}

export function WeekSection({
	wgBaseHref,
	agenda,
	todayKey,
	online,
	events,
	choresLoaded,
}: WeekSectionProps) {
	const t = useTranslations('home.week');
	const cards = [
		...agenda.overdue.map((item) => ({ item, overdue: true })),
		...agenda.upcoming.map((item) => ({ item, overdue: false })),
	].slice(0, AGENDA_VISIBLE);
	// Event times follow the device zone on the calendar but the Berlin clock here, so a device
	// elsewhere gets the same notice as on the calendar page.
	const showsEventTimes = cards.some(({ item }) => item.kind === 'event');
	return (
		<section aria-labelledby="week-heading" className="flex min-w-0 flex-col gap-3">
			<SectionHead id="week-heading" href={`${wgBaseHref}/calendar`} action={t('calendar')}>
				{t('heading')}
			</SectionHead>

			{events.loading && !events.loaded && cards.length === 0 && (
				<div
					className="-mx-5 flex gap-3 overflow-hidden px-5"
					aria-label={t('loading')}
					role="status"
				>
					{['a', 'b', 'c'].map((id) => (
						<Skeleton key={id} className="h-36 w-38 shrink-0 rounded-3xl" />
					))}
				</div>
			)}

			{events.failed && !(online === false && events.loaded) && (
				<LoadErrorBanner
					message={
						events.loaded
							? t('eventsStale')
							: t(cards.length > 0 ? 'eventsFailedChoresShown' : 'eventsFailed')
					}
					onRetry={events.retry}
					busy={events.loading}
					retryLabel={t('retryEvents')}
				/>
			)}

			{!choresLoaded && <p className="text-sm text-muted-foreground">{t('choresFailed')}</p>}

			{showsEventTimes && <TimeZoneNotice scope="dashboard" />}

			{cards.length > 0 && (
				<ul className="-mx-5 flex snap-x snap-proximity scroll-px-5 gap-3 overflow-x-auto px-5 [scrollbar-width:none]">
					{cards.map(({ item, overdue }) => (
						<AgendaCard key={item.key} item={item} todayKey={todayKey} overdue={overdue} />
					))}
				</ul>
			)}

			{choresLoaded && !events.failed && events.loaded && cards.length === 0 && (
				<p className="text-muted-foreground">{t('nothingPlanned')}</p>
			)}
		</section>
	);
}
