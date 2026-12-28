import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { dueDayKey } from '@/features/chores/chore-due-date';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { weekdayIndex } from '@/features/chores/chore-week';
import type { Chore, ChoreCompletion } from '@/features/chores/components/chore-types';
import { dateTimeFormat, shortWeekday } from '@/shared/i18n/intl';
import { Glyph } from '~/components/glyph';
import { MemberAvatar, Tappable, Typography } from '~/components/ui';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { FACE, FONT, RADIUS, TOUCH, useColors } from '~/lib/theme';

const DAYS = 7;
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

/** Chores done on a day. A chore only knows its last completion; `completions` brings the earlier ones. */
function choresDoneOn(chores: Chore[], completions: ChoreCompletion[], dayKey: string): Chore[] {
	const earlier = new Set(
		completions
			.filter(({ completedAt }) => dueDayKey(completedAt) === dayKey)
			.map(({ choreId }) => choreId),
	);
	return chores.filter(
		({ id, lastCompletedAt }) =>
			earlier.has(id) || (lastCompletedAt && dueDayKey(lastCompletedAt) === dayKey),
	);
}

/** Whose turn it is on a day; a day that is through shows a check, a free one ahead a dot. */
function DayMark({ due, done, free }: { due: Chore[]; done: boolean; free: boolean }) {
	const colors = useColors();
	const { find } = usePeople();
	const names = [...new Set(due.map((chore) => find(chore.assignedMemberId)?.name ?? null))];
	const people = names.filter((name) => name !== null);
	if (people.length > 0 && people.length === names.length && names.length <= FACES) {
		return (
			<View style={styles.mark}>
				{people.map((name, index) => (
					<View key={name} style={index ? { marginLeft: -4 } : null}>
						<MemberAvatar name={name} size={FACE.picture} ring={colors.background} />
					</View>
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
			{done ? (
				<View style={[styles.badge, { backgroundColor: colors.brand }]}>
					<Glyph name="check" size={12} color={colors.onBrand} strokeWidth={4} />
				</View>
			) : free ? (
				<View style={[styles.dot, { backgroundColor: colors.foreground }]} />
			) : null}
		</View>
	);
}

/**
 * Seven days in one narrow line, today in green, whose turn it is below each day. `start` is the
 * first day: today, or the Monday of this week with a way to the next one. `selected` is an offset
 * from today; a tap hands it over, and the parent decides what a second tap on it means.
 */
export function WeekStrip({
	chores,
	completions = [],
	selected,
	onSelect,
	start = 'today',
	counts = true,
}: {
	chores: Chore[];
	/** What was done since Monday. */
	completions?: ChoreCompletion[] | undefined;
	selected: number | null;
	onSelect: (offset: number) => void;
	start?: 'today' | 'monday';
	/** Say how many chores are open and done on a day; a day picker only names the day. */
	counts?: boolean;
}) {
	const t = useT();
	const colors = useColors();
	const [next, setNext] = useState(false);
	const monday = start === 'monday';
	const first = monday ? -weekdayIndex(berlinDayKey(new Date())) + (next ? DAYS : 0) : 0;
	return (
		<View>
			{monday ? (
				<View style={styles.head}>
					<Typography style={{ flex: 1 }}>{month.format(dayAt(first + 3))}</Typography>
					<Tappable
						accessibilityRole="button"
						accessibilityLabel={t(next ? 'chores.week.previous' : 'chores.week.next')}
						onPress={() => {
							tapFeedback();
							setNext(!next);
						}}
						style={styles.turn}
					>
						<Glyph
							name={next ? 'chevronLeft' : 'chevronRight'}
							size={20}
							color={colors.foreground}
						/>
					</Tappable>
				</View>
			) : null}
			<View style={styles.strip}>
				{Array.from({ length: DAYS }, (_, index) => {
					const offset = first + index;
					const date = dayAt(offset);
					const key = date.toISOString().slice(0, 10);
					const due = choresOfDay(chores, offset);
					const done = choresDoneOn(chores, completions, key);
					const today = offset === 0;
					const label = dayTitle(offset);
					const named = today ? t('chores.week.today', { day: label }) : label;
					const current = offset === (selected ?? 0);
					return (
						<Tappable
							key={key}
							accessibilityRole="button"
							accessibilityState={{ selected: offset === selected }}
							accessibilityLabel={
								counts
									? t('chores.week.day', {
											day: named,
											open: due.length,
											done: done.length,
											expected: 0,
											event: 'no',
										})
									: named
							}
							onPress={() => {
								tapFeedback();
								onSelect(offset);
							}}
							hitSlop={{ left: 3, right: 3 }}
							style={[styles.day, current && { backgroundColor: colors.secondary }]}
						>
							<Typography
								variant="meta"
								color="mutedForeground"
								maxFontSizeMultiplier={1.3}
								numberOfLines={1}
							>
								{shortWeekday(date, locale, 'UTC')}
							</Typography>
							<View style={[styles.date, today && { backgroundColor: colors.brand }]}>
								<Typography
									variant="strong"
									maxFontSizeMultiplier={1.2}
									color={
										today
											? 'onBrand'
											: offset < 0 && due.length === 0
												? 'mutedForeground'
												: 'foreground'
									}
								>
									{date.getUTCDate()}
								</Typography>
							</View>
							{chores.length > 0 ? (
								<DayMark due={due} done={done.length > 0} free={offset >= 0} />
							) : null}
						</Tappable>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	head: { flexDirection: 'row', alignItems: 'center', minHeight: TOUCH, marginBottom: 4 },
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
	mark: { height: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
	dot: { width: 4, height: 4, borderRadius: 2 },
	badge: {
		width: FACE.picture,
		height: FACE.picture,
		borderRadius: FACE.picture / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
});
