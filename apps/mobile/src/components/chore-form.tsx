import { type ReactNode, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Glyph, type GlyphName } from '~/components/glyph';
import { Avatar, Card, Tappable, Typography } from '~/components/ui';
import { CADENCE_MAX, type Cadence, everyText } from '~/lib/chore-text';
import { tapFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import { choreGlyph } from '~/lib/item-glyph';
import type { Person } from '~/lib/people';
import { FONT, TOUCH, useColors } from '~/lib/theme';

/** The usual chores of a flat: a short name for the chip and the title it stands for. */
const SUGGESTIONS = [
	{ label: 'native.choreBathroom', title: 'chores.templates.bathroom' },
	{ label: 'native.choreKitchen', title: 'chores.templates.kitchen' },
	{ label: 'native.choreRubbish', title: 'chores.templates.rubbish' },
	{ label: 'native.choreHallway', title: 'chores.templates.stairwell' },
] as const;

function Chip({
	label,
	accessibilityLabel,
	glyph,
	selected,
	role,
	onPress,
}: {
	label: string;
	accessibilityLabel?: string;
	glyph?: GlyphName;
	selected: boolean;
	role: 'radio' | 'button';
	onPress: () => void;
}) {
	const colors = useColors();
	const color = selected ? 'background' : 'foreground';
	return (
		<Tappable
			accessibilityRole={role}
			accessibilityLabel={accessibilityLabel ?? label}
			accessibilityState={role === 'radio' ? { checked: selected } : { selected }}
			onPress={() => {
				tapFeedback();
				onPress();
			}}
			style={[styles.chip, { backgroundColor: selected ? colors.foreground : colors.card }]}
		>
			{glyph ? <Glyph name={glyph} size={18} color={colors[color]} /> : null}
			<Typography variant="meta" color={color} style={{ fontFamily: FONT.semibold }}>
				{label}
			</Typography>
		</Tappable>
	);
}

/** Tapping one hands over the full title; the icon follows from the title everywhere. */
export function ChoreSuggestions({
	value,
	onPick,
}: {
	value?: string;
	onPick: (title: string) => void;
}) {
	const t = useT();
	return (
		<View style={styles.chips}>
			{SUGGESTIONS.map((suggestion) => {
				const title = t(suggestion.title);
				return (
					<Chip
						key={suggestion.title}
						role="button"
						label={t(suggestion.label)}
						accessibilityLabel={title}
						glyph={choreGlyph(title)}
						selected={value === title}
						onPress={() => onPick(title)}
					/>
				);
			})}
		</View>
	);
}

/** Who has the first turn; null leaves it open. */
export function StarterPicker({
	people,
	value,
	onChange,
}: {
	people: Person[];
	value: string | null;
	onChange: (id: string | null) => void;
}) {
	const t = useT();
	const colors = useColors();
	return (
		<View accessibilityRole="radiogroup" style={styles.starters}>
			{people.map((person) => (
				<Starter
					key={person.id}
					name={person.name}
					selected={person.id === value}
					onPress={() => onChange(person.id)}
				>
					<Avatar name={person.name} color={person.color} size={48} />
				</Starter>
			))}
			<Starter
				name={t('chores.form.nobody')}
				selected={value === null}
				onPress={() => onChange(null)}
			>
				<View style={[styles.nobody, { borderColor: colors.ring }]}>
					<Glyph name="minus" size={20} color={colors.mutedForeground} />
				</View>
			</Starter>
		</View>
	);
}

function Starter({
	name,
	selected,
	onPress,
	children,
}: {
	name: string;
	selected: boolean;
	onPress: () => void;
	children: ReactNode;
}) {
	const colors = useColors();
	return (
		<Tappable
			accessibilityRole="radio"
			accessibilityState={{ checked: selected }}
			accessibilityLabel={name}
			onPress={() => {
				tapFeedback();
				onPress();
			}}
			style={styles.starter}
		>
			<View
				style={[styles.starterRing, { borderColor: selected ? colors.foreground : 'transparent' }]}
			>
				{children}
			</View>
			<Typography
				variant="meta"
				numberOfLines={1}
				color={selected ? 'foreground' : 'mutedForeground'}
				style={{ fontFamily: selected ? FONT.bold : FONT.regular }}
			>
				{name}
			</Typography>
		</Tappable>
	);
}

const PRESETS: Cadence[] = [
	{ count: 1, unit: 'days' },
	{ count: 1, unit: 'weeks' },
	{ count: 2, unit: 'weeks' },
	{ count: 1, unit: 'months' },
];
const UNITS = [
	{ unit: 'days', label: 'native.choreDays' },
	{ unit: 'weeks', label: 'native.choreWeeks' },
	{ unit: 'months', label: 'native.choreMonths' },
] as const;
/** The stepper starts past the presets, so it opens on something they do not offer. */
const CUSTOM_START = 3;
const CUSTOM_MIN = 2;

/** `custom` shows the stepper for every rhythm the presets leave out. */
export function CadencePicker({
	value,
	custom,
	onChange,
}: {
	value: Cadence;
	custom: boolean;
	onChange: (value: Cadence, custom: boolean) => void;
}) {
	const t = useT();
	const named = {
		days: t('chores.cadence.daily'),
		weeks: t('chores.cadence.weekly'),
		months: t('chores.cadence.monthly'),
	};
	return (
		<View style={{ gap: 12 }}>
			<View accessibilityRole="radiogroup" style={styles.chips}>
				{PRESETS.map((preset) => (
					<Chip
						key={`${preset.count}${preset.unit}`}
						role="radio"
						label={preset.count === 1 ? named[preset.unit] : everyText(preset, t)}
						selected={!custom && preset.count === value.count && preset.unit === value.unit}
						onPress={() => onChange(preset, false)}
					/>
				))}
				<Chip
					role="radio"
					label={t('native.choreOtherRhythm')}
					selected={custom}
					onPress={() => {
						if (!custom) onChange({ count: CUSTOM_START, unit: value.unit }, true);
					}}
				/>
			</View>
			{custom ? <CadenceStepper value={value} onChange={(next) => onChange(next, true)} /> : null}
		</View>
	);
}

function CadenceStepper({
	value,
	onChange,
}: {
	value: Cadence;
	onChange: (value: Cadence) => void;
}) {
	const t = useT();
	const colors = useColors();
	const max = CADENCE_MAX[value.unit];
	const step = (by: number) => {
		const count = Math.min(max, Math.max(CUSTOM_MIN, value.count + by));
		if (count === value.count) return;
		tapFeedback();
		onChange({ ...value, count });
	};
	return (
		<Card style={{ padding: 8, gap: 8 }}>
			<View style={styles.stepper}>
				<StepButton
					glyph="minus"
					label={t('native.choreLess')}
					disabled={value.count <= CUSTOM_MIN}
					onStep={() => step(-1)}
				/>
				<Typography
					variant="strong"
					accessibilityLiveRegion="polite"
					style={{ flex: 1, textAlign: 'center', fontVariant: ['tabular-nums'] }}
				>
					{everyText(value, t)}
				</Typography>
				<StepButton
					glyph="plus"
					label={t('native.choreMore')}
					disabled={value.count >= max}
					onStep={() => step(1)}
				/>
			</View>
			<View
				accessibilityRole="radiogroup"
				style={[styles.units, { backgroundColor: colors.background }]}
			>
				{UNITS.map(({ unit, label }) => {
					const selected = unit === value.unit;
					return (
						<Tappable
							key={unit}
							accessibilityRole="radio"
							accessibilityState={{ checked: selected }}
							onPress={() => {
								tapFeedback();
								onChange({ unit, count: Math.min(value.count, CADENCE_MAX[unit]) });
							}}
							style={[styles.unit, selected && { backgroundColor: colors.foreground }]}
						>
							<Typography
								variant="meta"
								color={selected ? 'background' : 'foreground'}
								style={{ fontFamily: FONT.semibold }}
							>
								{t(label)}
							</Typography>
						</Tappable>
					);
				})}
			</View>
		</Card>
	);
}

const REPEAT_MS = 90;

/** Holding the button keeps counting, so distant values do not take dozens of taps. */
function StepButton({
	glyph,
	label,
	disabled,
	onStep,
}: {
	glyph: GlyphName;
	label: string;
	disabled: boolean;
	onStep: () => void;
}) {
	const colors = useColors();
	const latest = useRef(onStep);
	const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
	useEffect(() => {
		latest.current = onStep;
	});
	const stop = () => clearInterval(timer.current);
	useEffect(() => () => clearInterval(timer.current), []);
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onStep}
			onLongPress={() => {
				stop();
				timer.current = setInterval(() => latest.current(), REPEAT_MS);
			}}
			onPressOut={stop}
			style={[styles.step, { backgroundColor: colors.muted, opacity: disabled ? 0.45 : 1 }]}
		>
			<Glyph name={glyph} size={20} color={colors.foreground} />
		</Tappable>
	);
}

const styles = StyleSheet.create({
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	chip: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		minHeight: TOUCH,
		paddingHorizontal: 12,
		borderRadius: TOUCH / 2,
	},
	starters: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginLeft: -5 },
	starter: { width: 68, alignItems: 'center', gap: 4 },
	starterRing: { padding: 3, borderWidth: 2.5, borderRadius: 32 },
	nobody: {
		width: 48,
		height: 48,
		borderRadius: 24,
		borderWidth: 1.5,
		borderStyle: 'dashed',
		alignItems: 'center',
		justifyContent: 'center',
	},
	stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	step: {
		width: TOUCH,
		height: TOUCH,
		borderRadius: TOUCH / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
	units: { flexDirection: 'row', borderRadius: TOUCH / 2 },
	unit: {
		flex: 1,
		minHeight: TOUCH,
		borderRadius: TOUCH / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
});
