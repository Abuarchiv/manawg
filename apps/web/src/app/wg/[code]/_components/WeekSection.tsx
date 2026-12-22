'use client';

import { CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingTile } from '@/components/ui/thing';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { SectionHead } from '@/components/wg/SectionHead';
import { useText } from '@/components/wg/use-text';
import type { WeekAgenda, WeekAgendaItem } from '@/composition/dashboard-insights';
import { TimeZoneNotice } from '@/features/events/components/TimeZoneNotice';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { choreThing, eventThing } from '@/shared/things';

const AGENDA_VISIBLE = 4;

/** Day on the left, what happens on the right; a day's date shows once. */
function AgendaRow({
	item,
	todayKey,
	newDay,
}: {
	item: WeekAgendaItem;
	todayKey: string;
	newDay: boolean;
}) {
	const text = useText();
	const locale = useLocale() as Locale;
	const day = new Date(`${item.dayKey}T12:00:00.000Z`);
	const format = (options: Intl.DateTimeFormatOptions) =>
		dateTimeFormat(locale, { ...options, timeZone: 'Europe/Berlin' }).format(day);
	const thing = item.kind === 'chore' ? choreThing(item.title) : eventThing(item.title);
	return (
		<li className={cn('flex min-w-0 gap-4', newDay && 'not-first:mt-2')}>
			<span className="flex w-10 shrink-0 flex-col items-center pt-2">
				{newDay && (
					<>
						<span className="sr-only">
							{format({ weekday: 'long', day: 'numeric', month: 'long' })}
						</span>
						<span aria-hidden className="text-xs font-medium text-muted-foreground">
							{format({ weekday: 'short' }).replace('.', '')}
						</span>
						<span
							aria-hidden
							className={cn(
								'flex size-9 items-center justify-center rounded-full text-lg font-bold',
								item.dayKey === todayKey && 'bg-primary text-primary-foreground',
							)}
						>
							{Number(item.dayKey.slice(8))}
						</span>
					</>
				)}
			</span>
			<Link
				href={item.href}
				className="flex min-h-17 min-w-0 flex-1 items-center gap-3 rounded-xl py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
			>
				<span className="flex min-w-0 flex-1 flex-col">
					<span className="text-body font-semibold break-words">{item.title}</span>
					<span className="text-meta text-muted-foreground">{text(item.detail)}</span>
				</span>
				{thing ? (
					<ThingTile thing={thing} name={item.title} tinted={item.kind === 'chore'} />
				) : (
					<span className="flex size-13 shrink-0 items-center justify-center rounded-lg bg-secondary">
						<CalendarDays className="size-5.5" aria-hidden />
					</span>
				)}
			</Link>
		</li>
	);
}

function AgendaList({ items, todayKey }: { items: WeekAgendaItem[]; todayKey: string }) {
	return (
		<ul className="flex min-w-0 flex-col">
			{items.map((item, index) => (
				<AgendaRow
					key={item.key}
					item={item}
					todayKey={todayKey}
					newDay={item.dayKey !== items[index - 1]?.dayKey}
				/>
			))}
		</ul>
	);
}

function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
	return (
		<Link href={href} className={cn(buttonVariants({ variant: 'secondary' }), 'w-full')}>
			{children}
		</Link>
	);
}

interface WeekSectionProps {
	wgBaseHref: string;
	agenda: WeekAgenda;
	todayKey: string;
	online: boolean;
	events: { loading: boolean; loaded: boolean; failed: boolean; retry: () => void };
	/** Dashboard read state: chores come from it, events from their own read. */
	choresLoaded: boolean;
	choresFailed: boolean;
}

export function WeekSection({
	wgBaseHref,
	agenda,
	todayKey,
	online,
	events,
	choresLoaded,
	choresFailed,
}: WeekSectionProps) {
	const t = useTranslations('home.week');
	const overdueVisible = agenda.overdue.slice(0, AGENDA_VISIBLE);
	const upcomingVisible = agenda.upcoming.slice(0, AGENDA_VISIBLE);
	// Event times follow the device zone on the calendar but the Berlin clock here, so a device
	// elsewhere gets the same notice as on the calendar page.
	const showsEventTimes = [...overdueVisible, ...upcomingVisible].some(
		(item) => item.kind === 'event',
	);
	return (
		<section aria-labelledby="week-heading" className="flex min-w-0 flex-col gap-2">
			<SectionHead id="week-heading" href={`${wgBaseHref}/calendar`} action={t('calendar')}>
				{t('heading')}
			</SectionHead>

			{((events.loading && !events.loaded) || (!choresLoaded && !choresFailed)) && (
				<div className="flex min-w-0 flex-col gap-2" aria-label={t('loading')} role="status">
					<Skeleton className="h-13 w-full" />
					<Skeleton className="h-13 w-full" />
				</div>
			)}

			{events.failed && !(online === false && events.loaded) && (
				<LoadErrorBanner
					message={
						events.loaded
							? t('eventsStale')
							: choresLoaded
								? t('eventsFailedChoresShown')
								: t('eventsFailed')
					}
					onRetry={events.retry}
					busy={events.loading}
					retryLabel={t('retryEvents')}
				/>
			)}

			{!choresLoaded && choresFailed && (
				<p className="text-sm text-muted-foreground">{t('choresFailed')}</p>
			)}

			{showsEventTimes && <TimeZoneNotice scope="dashboard" />}

			{agenda.overdue.length > 0 && (
				<div className="flex min-w-0 flex-col gap-2">
					<h3 className="text-sm text-destructive-text">{t('overdue')}</h3>
					<AgendaList items={overdueVisible} todayKey={todayKey} />
					{agenda.overdue.length > overdueVisible.length && (
						<MoreLink href={`${wgBaseHref}/chores?filter=overdue`}>
							{t('allOverdue', { count: String(agenda.overdue.length) })}
						</MoreLink>
					)}
				</div>
			)}

			{upcomingVisible.length > 0 && (
				<div className="flex min-w-0 flex-col gap-2">
					{agenda.overdue.length > 0 && (
						<h3 className="text-sm text-muted-foreground">{t('upcoming')}</h3>
					)}
					<AgendaList items={upcomingVisible} todayKey={todayKey} />
					{agenda.upcoming.length > upcomingVisible.length && (
						<MoreLink href={`${wgBaseHref}/calendar`}>
							{t('moreUpcoming', { count: agenda.upcoming.length - upcomingVisible.length })}
						</MoreLink>
					)}
				</div>
			)}

			{choresLoaded &&
				!choresFailed &&
				!events.failed &&
				events.loaded &&
				agenda.overdue.length === 0 &&
				agenda.upcoming.length === 0 && (
					<p className="text-muted-foreground">{t('nothingPlanned')}</p>
				)}
		</section>
	);
}
