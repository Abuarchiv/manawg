import { type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';
import { CHORE_TITLE_MAX } from '@/features/chores/chore-limits';
import { capitalised } from '@/features/chores/components/chore-cadence';
import { choreThing } from '@/shared/things';
import { FaceGrid, useFaceTile } from '~/components/face-grid';
import { Glyph, type GlyphName } from '~/components/glyph';
import { LeadCard, LeadPhoto, LeadWords, PersonPanel } from '~/components/lead';
import { HOOK_ROOM, MemberAvatar, nameLines, Tappable, Typography } from '~/components/ui';
import { CADENCE_MAX, type Cadence, everyText } from '~/lib/chore-text';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import type { Person } from '~/lib/people';
import { BUTTON, caret, FACE, FONT, TOUCH, useColors } from '~/lib/theme';
import { useAnnounce } from '~/lib/use-announce';

/** One of a few short answers side by side. */
export function Chip({
	label,
	selected,
	onPress,
}: {
	label: string;
	selected: boolean;
	onPress: () => void;
}) {
	const colors = useColors();
	return (
		<Tappable
			accessibilityRole="radio"
			accessibilityLabel={label}
			accessibilityState={{ checked: selected }}
			hitSlop={{ top: 2, bottom: 2 }}
			onPress={() => {
				tapFeedback();
				onPress();
			}}
			style={[styles.chip, { backgroundColor: selected ? colors.brand : colors.secondary }]}
		>
			<Typography
				variant="meta"
				color={selected ? 'onBrand' : 'foreground'}
				style={{ fontFamily: FONT.semibold }}
			>
				{label}
			</Typography>
		</Tappable>
	);
}

/** The title of the chore typed on the colour of whoever has the first turn; the photo follows the words. */
export function ChoreTitle({
	name,
	value,
	...field
}: {
	ref?: Ref<TextInputInstance>;
	value: string;
	onChange: (title: string) => void;
	/** Whose turn it is first; without one the panel is grey. */
	name: string | null;
	placeholder: string;
	label: string;
	autoFocus: boolean;
}) {
	return (
		<PersonPanel name={name}>
			<LeadCard center>
				<LeadPhoto thing={choreThing(value, locale)} />
				<LeadWords>
					<TitleField value={value} {...field} />
				</LeadWords>
			</LeadCard>
		</PersonPanel>
	);
}

/** Inside the panel, so the words and the cursor have the colours of the panel. */
function TitleField({
	ref,
	value,
	onChange,
	placeholder,
	label,
	autoFocus,
}: {
	ref?: Ref<TextInputInstance> | undefined;
	value: string;
	onChange: (title: string) => void;
	placeholder: string;
	label: string;
	autoFocus: boolean;
}) {
	const colors = useColors();
	const [width, setWidth] = useState(0);
	const text = value || placeholder;
	// A title starts loud and steps down as it gets longer, and until its longest word fits the line.
	const loud = text.length <= 18 ? 28 : text.length <= 40 ? 24 : 20;
	const longest = Math.max(...text.split(' ').map((word) => word.length));
	const size = width ? Math.min(loud, Math.max(16, Math.floor(width / (longest * 0.56)))) : loud;
	const words = {
		minHeight: TOUCH,
		fontFamily: FONT.semibold,
		fontSize: size,
		lineHeight: Math.round(size * 1.14),
		letterSpacing: -size * 0.035,
		padding: 0,
		...HOOK_ROOM,
	};
	return (
		<View>
			{/* Not the field's own: Android ignores its line height there and cuts off the second line. */}
			{value ? null : (
				<Text
					accessibilityElementsHidden
					importantForAccessibility="no"
					style={[words, { color: colors.mutedForeground }]}
				>
					{placeholder}
				</Text>
			)}
			<TextInput
				ref={ref}
				accessibilityLabel={label}
				value={value}
				onChangeText={(text) => onChange(text.replace(/\s*\n\s*/g, ' ').trimStart())}
				{...caret(colors.foreground)}
				maxLength={CHORE_TITLE_MAX}
				autoFocus={autoFocus}
				onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
				multiline
				submitBehavior="blurAndSubmit"
				returnKeyType="done"
				style={[
					words,
					{ color: colors.foreground, textAlignVertical: 'top' },
					value ? null : StyleSheet.absoluteFill,
				]}
			/>
		</View>
	);
}

/** Who has the first turn; null leaves it open. */
export function StarterPicker({
	people,
	you,
	value,
	onChange,
}: {
	people: Person[];
	/** The member who is looking; shown as "you". */
	you: string;
	value: string | null;
	onChange: (id: string | null) => void;
}) {
	const t = useT();
	const colors = useColors();
	return (
		<FaceGrid count={people.length + 1} accessibilityRole="radiogroup">
			{people.map((person) => (
				<Starter
					key={person.id}
					name={person.name}
					label={person.id === you ? t('native.you') : person.name}
					selected={person.id === value}
					onPress={() => onChange(person.id)}
				>
					<MemberAvatar name={person.name} size={FACE.strip} />
				</Starter>
			))}
			<Starter
				name={t('chores.form.nobody')}
				label={t('chores.form.nobody')}
				selected={value === null}
				onPress={() => onChange(null)}
			>
				<View style={[styles.nobody, { borderColor: colors.input }]} />
			</Starter>
		</FaceGrid>
	);
}

function Starter({
	name,
	label,
	selected,
	onPress,
	children,
}: {
	name: string;
	label: string;
	selected: boolean;
	onPress: () => void;
	children: ReactNode;
}) {
	const colors = useColors();
	const width = useFaceTile();
	return (
		<Tappable
			accessibilityRole="radio"
			accessibilityState={{ checked: selected }}
			accessibilityLabel={name}
			onPress={() => {
				tapFeedback();
				onPress();
			}}
			style={[styles.starter, width ? { width } : null]}
		>
			<View
				style={[styles.starterRing, { borderColor: selected ? colors.foreground : 'transparent' }]}
			>
				{children}
				{selected ? (
					<View
						style={[
							styles.picked,
							{ backgroundColor: colors.brand, boxShadow: `0 0 0 2px ${colors.background}` },
						]}
					>
						<Glyph name="check" size={12} color={colors.onBrand} strokeWidth={4} />
					</View>
				) : null}
			</View>
			<Typography
				variant="meta"
				numberOfLines={nameLines()}
				color={selected ? 'foreground' : 'mutedForeground'}
				style={{ fontFamily: selected ? FONT.semibold : FONT.regular, textAlign: 'center' }}
			>
				{label}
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

/** The rhythms the chips offer; any other one is set with the stepper. */
export const isPreset = (value: Cadence) =>
	PRESETS.some(({ count, unit }) => count === value.count && unit === value.unit);

const NAMED = {
	days: 'chores.cadence.daily',
	weeks: 'chores.cadence.weekly',
	months: 'chores.cadence.monthly',
} as const;

/** A rhythm on its own, as a chip or as the answer of its row. */
export const cadenceLabel = (value: Cadence, t: ReturnType<typeof useT>) =>
	capitalised(value.count === 1 ? t(NAMED[value.unit]) : everyText(value, t));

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
	return (
		<View style={{ gap: 12 }}>
			<View accessibilityRole="radiogroup" style={styles.chips}>
				{PRESETS.map((preset) => (
					<Chip
						key={`${preset.count}${preset.unit}`}
						label={cadenceLabel(preset, t)}
						selected={!custom && preset.count === value.count && preset.unit === value.unit}
						onPress={() => onChange(preset, false)}
					/>
				))}
				<Chip
					label={capitalised(t('native.choreOtherRhythm'))}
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
	const rhythm = everyText(value, t);
	useAnnounce(rhythm);
	const step = (by: number) => {
		const count = Math.min(max, Math.max(CUSTOM_MIN, value.count + by));
		if (count === value.count) return;
		tapFeedback();
		onChange({ ...value, count });
	};
	return (
		<View style={{ gap: 12 }}>
			<View style={styles.stepper}>
				<StepButton
					glyph="minus"
					label={t('native.choreLess')}
					disabled={value.count <= CUSTOM_MIN}
					onStep={() => step(-1)}
				/>
				<Typography variant="strong" style={{ flex: 1, textAlign: 'center' }}>
					{rhythm}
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
				style={[styles.units, { backgroundColor: colors.secondary }]}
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
							style={[styles.unit, selected && { backgroundColor: colors.brand }]}
						>
							<Typography
								variant="meta"
								color={selected ? 'onBrand' : 'foreground'}
								style={{ fontFamily: FONT.semibold }}
							>
								{t(label)}
							</Typography>
						</Tappable>
					);
				})}
			</View>
		</View>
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
			style={[styles.step, { backgroundColor: colors.secondary, opacity: disabled ? 0.45 : 1 }]}
		>
			<Glyph name={glyph} size={20} color={colors.foreground} />
		</Tappable>
	);
}

const styles = StyleSheet.create({
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	chip: {
		justifyContent: 'center',
		minHeight: BUTTON,
		paddingHorizontal: 16,
		borderRadius: BUTTON / 2,
	},
	starter: { width: 68, alignItems: 'center', gap: 4, paddingVertical: 4 },
	starterRing: { padding: 3, borderWidth: 2, borderColor: 'transparent', borderRadius: 40 },
	picked: {
		position: 'absolute',
		top: -2,
		right: -4,
		width: 22,
		height: 22,
		borderRadius: 11,
		alignItems: 'center',
		justifyContent: 'center',
	},
	nobody: {
		width: FACE.strip,
		height: FACE.strip,
		borderRadius: FACE.strip / 2,
		borderWidth: 2,
		borderStyle: 'dashed',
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
