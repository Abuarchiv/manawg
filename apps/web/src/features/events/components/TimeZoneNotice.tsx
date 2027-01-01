'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useWg } from '@/components/wg/WgContextProvider';
import { deviceTimeZone } from '@/core/utils/device-time-zone';
import { dayKeyOf, wallMinutes } from '@/core/utils/flat-day';
import { timeZoneLabel } from '@/core/validators/time-zone';

/** Vienna and Berlin are two zones with one clock, in winter and in summer. Samoa's two are a day apart. */
function sameClock(a: string, b: string): boolean {
	const year = new Date().getFullYear();
	return [0, 6].every((month) => {
		const date = new Date(Date.UTC(year, month, 15));
		return wallMinutes(date, a) === wallMinutes(date, b) && dayKeyOf(date, a) === dayKeyOf(date, b);
	});
}

/**
 * Times are shown and entered in the device's time zone, while repeats and reminders follow the
 * flat's. A device elsewhere sees the difference named instead of finding it in a time.
 */
export function TimeZoneNotice() {
	const t = useTranslations('events.page');
	const { wg } = useWg();
	const [device, setDevice] = useState<string>();
	useEffect(() => setDevice(deviceTimeZone()), []);
	if (!device || sameClock(device, wg.timeZone)) return null;
	return (
		<Alert>
			<AlertDescription>
				{t('timeZoneNotice', { zone: timeZoneLabel(device), flat: timeZoneLabel(wg.timeZone) })}
			</AlertDescription>
		</Alert>
	);
}
