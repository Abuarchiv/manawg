import { StyleSheet, View } from 'react-native';
import { berlinDayKey } from '@/core/utils/berlin-day';
import type { PlanDay } from '@/features/chores/chore-week';
import type { Chore } from '@/features/chores/components/chore-types';
import { dateTimeFormat, shortWeekday } from '@/shared/i18n/intl';
import { Glyph } from '~/components/glyph';
import { Button, MemberAvatar, Tappable, Typography } from '~/components/ui';
import { opening } from '~/lib/day-label';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { FACE, FONT, RADIUS, TOUCH, useColors } from '~/lib/theme';
import { useToday } from '~/lib/use-today';

/** Faces side by side below a day; more people than that become a number. */
const FACES = 2;
const DATE = 28;

const longDay = dateTimeFormat(locale, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: 'UTC',
});
const month = dateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });

const noon = (dayKey: string) => new Date(`${dayKey}T12:00:00Z`);

export const dayTitle = (dayKey: string) => longDay.format(noon(dayKey));

/**
 * Whose turn it is on a day; a day that is through shows a check, one with an event or a round to
 * come a dot.
 */
function DayMark({ day: { due, done, expected }, event }: { day: PlanDay<Chore>; event: boolean }) {
	const colors = useColors();
	const { find } = usePeople();
	const names = [...new Set(due.map((chore) => find(chore.assignedMemberId)?.name ?? null))];
	const people = names.filter((name) => name !== null);
	if (people.length > 0 && people.length === names.length && names.length <= FACES) {
		return (
			<View style={styles.mark}>
				{people.map((name) => (
					<MemberAvatar key={name} name={name} size={FACE.picture} />
				))}
			</View>
		);
	}
	if (names.length > 0) {
		return (
			<View style={styles.mark}>
				<View style={[styles.badge, { backgroundColor: colors.foreground }]}>
					<Typography
						variant="meta"
						allowFontScaling={false}
						style={{ color: colors.background, fontFamily: FONT.semibold, fontSize: 12 }}
					>
						{due.length}
					</Typography>
				</View>
			</View>
		);
	}
	return (
		<View style={styles.mark}>
			{done.length > 0 ? (
				<View style={[styles.badge, { backgroundColor: colors.brand }]}>
					<Glyph name="check" size={12} color={colors.onBrand} strokeWidth={4} />
				</View>
			) : event || expected.length > 0 ? (
				<View style={[styles.dot, { backgroundColor: colors.foreground }]} />
			) : null}
		</View>
	);
}

/**
 * Seven days in one narrow line, today in green, whose turn it is below each day. A tap hands the
 * day over; the parent decides what a second tap on it means.
 */
export function WeekStrip({
	days,
	selected,
	onSelect,
	turned = false,
	onTurn,
	onMonth,
	eventDays,
	plain = false,
}: {
	days: PlanDay<Chore>[];
	selected: string | null;
	onSelect: (dayKey: string) => void;
	/** The next week is in front. */
	turned?: boolean;
	/** With it the month stands above the days, beside the way to the other week. */
	onTurn?: (turned: boolean) => void;
	/** Opens the calendar, from beside the month. */
	onMonth?: () => void;
	/** Days with an event. */
	eventDays?: ReadonlySet<string>;
	/** A picker only names the days; it does not say what is open and done on them. */
	plain?: boolean;
}) {
	const t = useT();
	const colors = useColors();
	const todayKey = berlinDayKey(new Date(useToday()));
	// The month most days of the week belong to.
	const middle = days[3];
	return (
		<View>
			{onTurn && middle ? (
				<View style={styles.head}>
					<Typography style={{ flexGrow: 1 }}>{opening(month.format(noon(middle.key)))}</Typography>
					<View style={styles.ways}>
						{onMonth ? (
							<Button
								variant="plain"
								label={t('events.page.month')}
								onPress={onMonth}
								leading={<Glyph name="calendar" size={18} color={colors.foreground} />}
							/>
						) : null}
						<Tappable
							accessibilityRole="button"
							accessibilityLabel={t(turned ? 'chores.week.previous' : 'chores.week.next')}
							onPress={() => {
								tapFeedback();
								onTurn(!turned);
							}}
							style={styles.turn}
						>
							<Glyph
								name={turned ? 'chevronLeft' : 'chevronRight'}
								size={20}
								color={colors.foreground}
							/>
						</Tappable>
					</View>
				</View>
			) : null}
			<View style={styles.strip}>
				{days.map((day) => {
					const { key, due, done, expected } = day;
					const date = noon(key);
					const today = key === todayKey;
					const label = dayTitle(key);
					const named = today ? t('chores.week.today', { day: label }) : label;
					const current = key === (selected ?? todayKey);
					return (
						<Tappable
							key={key}
							accessibilityRole="button"
							accessibilityState={{ selected: key === selected }}
							accessibilityLabel={
								plain
									? named
									: t('chores.week.day', {
											day: named,
											open: due.length,
											done: done.length,
											expected: expected.length,
											event: eventDays?.has(key) ? 'yes' : 'no',
										})
							}
							onPress={() => {
								tapFeedback();
								onSelect(key);
							}}
							hitSlop={{ left: 3, right: 3 }}
							style={[styles.day, current && { backgroundColor: colors.secondary }]}
						>
							<Typography
								variant="meta"
								color="mutedForeground"
								maxFontSizeMultiplier={1.3}
								numberOfLines={1}
								adjustsFontSizeToFit
							>
								{shortWeekday(date, locale, 'UTC')}
							</Typography>
							<View
								// Android draws a square once a flattened view gets a colour later.
								collapsable={false}
								style={[styles.date, today && { backgroundColor: colors.brand }]}
							>
								<Typography
									variant="strong"
									maxFontSizeMultiplier={1.2}
									color={
										today
											? 'onBrand'
											: key < todayKey && due.length === 0
												? 'mutedForeground'
												: 'foreground'
									}
								>
									{date.getUTCDate()}
								</Typography>
							</View>
							{plain ? null : <DayMark day={day} event={eventDays?.has(key) ?? false} />}
						</Tappable>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	/** Large text puts the ways onto a second line. */
	head: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		minHeight: TOUCH,
		marginBottom: 4,
	},
	ways: { flexDirection: 'row', alignItems: 'center', marginLeft: 'auto' },
	turn: {
		width: TOUCH,
		height: TOUCH,
		marginRight: -12,
		alignItems: 'center',
		justifyContent: 'center',
	},
	strip: { flexDirection: 'row', marginHorizontal: -4, gap: 2 },
	day: {
		flex: 1,
		minWidth: 0,
		alignItems: 'center',
		gap: 2,
		paddingVertical: 6,
		borderRadius: RADIUS.card,
		borderCurve: 'continuous',
	},
	date: {
		width: DATE,
		height: DATE,
		borderRadius: DATE / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
	mark: {
		height: 24,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 2,
	},
	dot: { width: 4, height: 4, borderRadius: 2 },
	badge: {
		width: FACE.picture,
		height: FACE.picture,
		borderRadius: FACE.picture / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
});
