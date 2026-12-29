import type { ReactNode } from 'react';
import { View } from 'react-native';
import { dateTimeFormat, shortWeekday } from '@/shared/i18n/intl';
import { Typography } from '~/components/ui';
import { locale } from '~/lib/i18n';

const weekday = dateTimeFormat(locale, { weekday: 'short', timeZone: 'Europe/Berlin' });

/** The days below each other, each with its date on the left of what is on it. */
export function DayList({ days }: { days: { key: string; rows: ReactNode }[] }) {
	return (
		<View style={{ gap: 8 }}>
			{days.map(({ key, rows }) => (
				<View key={key} style={{ flexDirection: 'row', gap: 14 }}>
					{key ? <DayLeaf dayKey={key} /> : null}
					<View style={{ flex: 1, minWidth: 0 }}>{rows}</View>
				</View>
			))}
		</View>
	);
}

/** The day once, on the left of everything that falls due on it. */
function DayLeaf({ dayKey }: { dayKey: string }) {
	const date = new Date(`${dayKey}T12:00:00Z`);
	return (
		<View
			accessible
			accessibilityLabel={`${weekday.format(date)} ${Number(dayKey.slice(8))}`}
			style={{ minWidth: 28, paddingTop: 10, alignItems: 'center' }}
		>
			<Typography variant="meta" color="mutedForeground" style={{ fontSize: 12, lineHeight: 16 }}>
				{shortWeekday(date, locale, 'Europe/Berlin')}
			</Typography>
			<Typography variant="strong">{Number(dayKey.slice(8))}</Typography>
		</View>
	);
}
