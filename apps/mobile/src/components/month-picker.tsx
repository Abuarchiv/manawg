import { useState } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import { dayKeyOf } from '@/core/utils/flat-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { type WeekStart, weekStartOf } from '@/core/utils/week-start';
import { weekdayIndex } from '@/features/chores/chore-week';
import { dateTimeFormat, shortWeekday } from '@/shared/i18n/intl';
import { Glyph } from '~/components/glyph';
import { Tappable, Typography } from '~/components/ui';
import { opening } from '~/lib/day-label';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { useFlat } from '~/lib/session';
import { TOUCH, useColors } from '~/lib/theme';
import { useAnnounce } from '~/lib/use-announce';
import { useToday } from '~/lib/use-today';

const DAYS = 7;
const DATE = 36;

const longDay = dateTimeFormat(locale, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC',
});
const monthName = dateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });

const noon = (dayKey: string) => new Date(`${dayKey}T12:00:00Z`);

/** `month` is `YYYY-MM`. */
function shiftMonth(month: string, by: number): string {
	const date = noon(`${month}-01`);
	date.setUTCMonth(date.getUTCMonth() + by);
	return date.toISOString().slice(0, 7);
}

/** The days of a month in rows of one week; null fills up the first and the last one. */
function weeksOf(month: string, weekStart: WeekStart): (string | null)[][] {
	const last = noon(`${shiftMonth(month, 1)}-01`).getTime() - MS_PER_DAY;
	const cells: (string | null)[] = Array.from(
		{ length: weekdayIndex(`${month}-01`, weekStart) },
		() => null,
	);
	for (let day = 1; day <= new Date(last).getUTCDate(); day++) {
		cells.push(`${month}-${String(day).padStart(2, '0')}`);
	}
	while (cells.length % DAYS > 0) cells.push(null);
	return Array.from({ length: cells.length / DAYS }, (_, row) =>
		cells.slice(row * DAYS, (row + 1) * DAYS),
	);
}

const NAME_LINE = 18;
const NAME_SCALE_MAX = 1.3;

/** "Mon" over a column of days. A long one gets smaller and keeps its line, so the figures below stay level. */
export function WeekdayName({ date }: { date: Date }) {
	return (
		<View
			style={{
				minHeight: NAME_LINE * Math.min(PixelRatio.getFontScale(), NAME_SCALE_MAX),
				justifyContent: 'center',
			}}
		>
			<Typography
				variant="meta"
				color="mutedForeground"
				maxFontSizeMultiplier={NAME_SCALE_MAX}
				numberOfLines={1}
				adjustsFontSizeToFit
			>
				{shortWeekday(date, locale, 'UTC')}
			</Typography>
		</View>
	);
}

/** One month to pick a day from; `min` and `max` are the first and the last day on offer. */
export function MonthPicker({
	value,
	onChange,
	min,
	max,
	markOf,
	onMonth,
}: {
	/** The chosen day as `YYYY-MM-DD`; it may lie outside the days on offer. */
	value: string;
	onChange: (day: string) => void;
	min?: string;
	max?: string;
	/** What is on a day, for a dot below its number. */
	markOf?: (day: string) => { events: number; chores: number };
	/** The month turned to, as `YYYY-MM`. */
	onMonth?: (month: string) => void;
}) {
	const t = useT();
	const colors = useColors();
	const flat = useFlat();
	const weekStart = weekStartOf(flat);
	const today = dayKeyOf(new Date(useToday()), flat.timeZone);
	const [month, setMonth] = useState((value || today).slice(0, 7));
	const turn = (by: -1 | 1) => {
		const target = shiftMonth(month, by);
		const beyond = by < 0 ? min && target < min.slice(0, 7) : max && target > max.slice(0, 7);
		return (
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={t(by < 0 ? 'events.month.previous' : 'events.month.next', {
					month: monthName.format(noon(`${target}-01`)),
				})}
				accessibilityState={{ disabled: Boolean(beyond) }}
				disabled={Boolean(beyond)}
				onPress={() => {
					tapFeedback();
					setMonth(target);
					onMonth?.(target);
				}}
				style={[styles.turn, beyond ? { opacity: 0.3 } : null]}
			>
				<Glyph name={by < 0 ? 'chevronLeft' : 'chevronRight'} size={20} color={colors.foreground} />
			</Tappable>
		);
	};
	const weeks = weeksOf(month, weekStart);
	const shown = opening(monthName.format(noon(`${month}-01`)));
	useAnnounce(shown);
	return (
		<View style={{ paddingBottom: 12 }}>
			<View style={styles.head}>
				<Typography style={{ flex: 1 }}>{shown}</Typography>
				{turn(-1)}
				{turn(1)}
			</View>
			<View
				accessibilityElementsHidden
				importantForAccessibility="no-hide-descendants"
				style={styles.week}
			>
				{/* The seventh of January 2024 was a Sunday. */}
				{Array.from(
					{ length: DAYS },
					(_, index) => new Date(Date.UTC(2024, 0, 7 + weekStart + index, 12)),
				).map((date) => (
					<View key={date.getTime()} style={styles.name}>
						<WeekdayName date={date} />
					</View>
				))}
			</View>
			{weeks.map((week) => (
				<View key={week.find((day) => day !== null)} style={styles.week}>
					{week.map((day, index) => {
						// biome-ignore lint/suspicious/noArrayIndexKey: an empty cell has nothing but its place
						if (!day) return <View key={index} style={styles.day} />;
						const off = (min !== undefined && day < min) || (max !== undefined && day > max);
						const selected = day === value;
						const mark = markOf?.(day);
						const named = longDay.format(noon(day));
						const date = day === today ? t('chores.week.today', { day: named }) : named;
						return (
							<Tappable
								key={day}
								accessibilityRole="button"
								accessibilityLabel={
									mark
										? t('events.month.dayLabel', {
												date,
												events: mark.events,
												hasChores: mark.chores > 0 ? 'yes' : 'no',
											})
										: date
								}
								accessibilityState={{ selected, disabled: off }}
								disabled={off}
								onPress={() => {
									tapFeedback();
									onChange(day);
								}}
								style={styles.day}
							>
								<View
									// Android draws a square once a flattened view gets a colour later.
									collapsable={false}
									style={[
										styles.date,
										selected
											? { backgroundColor: colors.brand }
											: day === today && { backgroundColor: colors.secondary },
									]}
								>
									<Typography
										variant={selected || day === today ? 'strong' : 'body'}
										maxFontSizeMultiplier={1.2}
										color={selected ? 'onBrand' : off ? 'mutedForeground' : 'foreground'}
										style={off && !selected ? { opacity: 0.5 } : null}
									>
										{Number(day.slice(8))}
									</Typography>
									{mark && mark.events + mark.chores > 0 ? (
										<View
											style={[
												styles.mark,
												{
													backgroundColor: selected
														? colors.onBrand
														: mark.events > 0
															? colors.foreground
															: colors.mutedForeground,
												},
											]}
										/>
									) : null}
								</View>
							</Tappable>
						);
					})}
				</View>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	head: { flexDirection: 'row', alignItems: 'center', minHeight: TOUCH },
	turn: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
	week: { flexDirection: 'row' },
	name: { flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: 4 },
	day: { flex: 1, minWidth: 0, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
	date: {
		width: DATE,
		height: DATE,
		borderRadius: DATE / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
	mark: { position: 'absolute', bottom: 3, width: 4, height: 4, borderRadius: 2 },
});
