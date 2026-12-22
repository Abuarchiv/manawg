'use client';

import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { SectionHead } from '@/components/wg/SectionHead';
import type { DashboardData } from '@/composition/dashboard-data';
import { ActivityFeed } from './ActivityFeed';

interface WgNewsSectionProps {
	wgBaseHref: string;
	loaded: boolean;
	failed: boolean;
	/** Others' entries since this member's last visit, newest first. */
	newItems: DashboardData['activity'];
	/** Server time of the last visit in ms; `null` without a marker, `undefined` until it was read. */
	lastSeen: number | null | undefined;
}

const MAX_NEW_ROWS = 5;

export function WgNewsSection({
	wgBaseHref,
	loaded,
	failed,
	newItems,
	lastSeen,
}: WgNewsSectionProps) {
	const t = useTranslations('home.news');
	const ready = loaded && lastSeen !== undefined;

	return (
		<section aria-labelledby="wg-now-heading" className="flex min-w-0 flex-col gap-2">
			<SectionHead id="wg-now-heading" href={`${wgBaseHref}/activity`} action={t('allActivity')}>
				{ready && newItems.length > 0 ? t('headingNew') : t('heading')}
			</SectionHead>
			{!ready ? (
				failed ? (
					<p className="text-muted-foreground">{t('failed')}</p>
				) : (
					<div className="flex flex-col gap-2" aria-label={t('loading')} role="status">
						<Skeleton className="h-13 w-full" />
						<Skeleton className="h-13 w-full" />
					</div>
				)
			) : newItems.length > 0 ? (
				<ActivityFeed items={newItems.slice(0, MAX_NEW_ROWS)} />
			) : (
				// Without a marker (first visit, blocked storage) the app cannot say what is new.
				lastSeen !== null && <p className="text-muted-foreground">{t('headingNone')}</p>
			)}
		</section>
	);
}
