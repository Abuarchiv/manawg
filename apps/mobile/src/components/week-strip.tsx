import { StyleSheet, View } from 'react-native';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { calendarDayDistance } from '@/features/chores/chore-status';
import type { Chore } from '@/features/chores/components/chore-types';
import { Disc, Tappable, Typography } from '~/components/ui';
import { tapFeedback } from '~/lib/haptics';
import { locale } from '~/lib/i18n';
import { choreGlyph } from '~/lib/item-glyph';
import { usePeople } from '~/lib/people';
import { FONT, useColors } from '~/lib/theme';

const DAYS = 7;
const MAX_DOTS = 3;
const DOT = 26;

const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
const longDay = new Intl.DateTimeFormat(locale, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: 'UTC',
});

/** Noon UTC of the flat's calendar day, `offset` days from today: safe to format in UTC. */
function dayAt(offset: number): Date {
	const today = new Date(`${berlinDayKey(new Date())}T12:00:00Z`);
	return new Date(today.getTime() + offset * MS_PER_DAY);
}

export function dayTitle(offset: number): string {
	return longDay.format(dayAt(offset));
}

/** Chores of the day `offset` days from today; today also holds everything overdue. */
export function choresOfDay(chores: Chore[], offset: number): Chore[] {
	return chores
		.filter((chore) => {
			const days = calendarDayDistance(chore.nextDueAt, Date.now());
			return days !== null && (offset === 0 ? days <= 0 : days === offset);
		})
		.sort((a, b) => a.nextDueAt.localeCompare(b.nextDueAt));
}

/** The coming week of the flat: what is due as an icon, whose it is as its colour. */
export function WeekStrip({
	chores,
	selected,
	onSelect,
}: {
	chores: Chore[];
	selected: number;
	onSelect: (offset: number) => void;
}) {
	const colors = useColors();
	const { colorOf } = usePeople();
	return (
		<View style={styles.strip}>
			{Array.from({ length: DAYS }, (_, offset) => {
				const date = dayAt(offset);
				const due = choresOfDay(chores, offset);
				const active = offset === selected;
				const today = offset === 0;
				return (
					<Tappable
						// biome-ignore lint/suspicious/noArrayIndexKey: the position is the day
						key={offset}
						accessibilityRole="button"
						accessibilityState={{ selected: active }}
						accessibilityLabel={[dayTitle(offset), ...due.map((chore) => chore.title)].join(', ')}
						onPress={() => {
							tapFeedback();
							onSelect(offset);
						}}
						style={styles.day}
					>
						<Typography
							variant="meta"
							maxFontSizeMultiplier={1.3}
							color={active ? 'foreground' : 'mutedForeground'}
							style={{ fontSize: 13, fontFamily: active ? FONT.semibold : FONT.regular }}
						>
							{weekday.format(date).replace('.', '')}
						</Typography>
						<View
							style={[
								styles.date,
								active && { backgroundColor: today ? colors.accent : colors.foreground },
							]}
						>
							<Typography
								variant="strong"
								maxFontSizeMultiplier={1.2}
								style={{
									fontVariant: ['tabular-nums'],
									color: active
										? today
											? colors.accentForeground
											: colors.background
										: colors.foreground,
								}}
							>
								{date.getUTCDate()}
							</Typography>
						</View>
						<View style={styles.dots}>
							{due.slice(0, MAX_DOTS).map((chore) => (
								<Disc
									key={chore.id}
									glyph={choreGlyph(chore.title)}
									color={colorOf(chore.assignedMemberId)}
									size={DOT}
								/>
							))}
							{due.length > MAX_DOTS ? (
								<Typography variant="meta" color="mutedForeground" allowFontScaling={false}>
									{`+${due.length - MAX_DOTS}`}
								</Typography>
							) : null}
						</View>
					</Tappable>
				);
			})}
		</View>
	);
}

const styles = StyleSheet.create({
	strip: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -6 },
	day: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 4 },
	date: {
		width: 40,
		height: 40,
		borderRadius: 20,
		alignItems: 'center',
		justifyContent: 'center',
	},
	dots: { gap: 4, alignItems: 'center' },
});
