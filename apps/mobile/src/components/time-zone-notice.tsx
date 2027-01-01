import { getCalendars } from 'expo-localization';
import { sameClock } from '@/core/utils/flat-day';
import { isTimeZone, timeZoneLabel } from '@/core/validators/time-zone';
import { Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { useFlat } from '~/lib/session';

/** Names the difference where the phone runs on another clock than the flat, as on the web. */
export function TimeZoneNotice() {
	const t = useT();
	const { timeZone } = useFlat();
	const device = getCalendars()[0]?.timeZone;
	if (!isTimeZone(device) || sameClock(device, timeZone)) return null;
	return (
		<Typography variant="meta" color="mutedForeground">
			{t('events.page.timeZoneNotice', {
				zone: timeZoneLabel(device),
				flat: timeZoneLabel(timeZone),
			})}
		</Typography>
	);
}
