'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const WG_TIME_ZONE = 'Europe/Berlin';

/**
 * Times are shown and entered in the device's time zone, while repeats and reminders follow
 * Berlin time. A device elsewhere sees the difference named instead of finding it in a time.
 * The dashboard list is formatted on the Berlin clock, so it names that instead.
 */
export function TimeZoneNotice({ scope = 'calendar' }: { scope?: 'calendar' | 'dashboard' }) {
	const tCalendar = useTranslations('events.page');
	const tDashboard = useTranslations('home.week');
	const [zone, setZone] = useState<string | null>(null);
	useEffect(() => {
		try {
			const device = new Intl.DateTimeFormat().resolvedOptions().timeZone;
			setZone(device && device !== WG_TIME_ZONE ? device : null);
		} catch {
			setZone(null);
		}
	}, []);
	if (!zone) return null;
	return (
		<Alert>
			<AlertDescription>
				{scope === 'dashboard'
					? tDashboard('timeZoneNotice', { zone })
					: tCalendar('timeZoneNotice', { zone })}
			</AlertDescription>
		</Alert>
	);
}
