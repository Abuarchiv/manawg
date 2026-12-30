import { type ComponentProps, type ReactNode, type Ref, useState } from 'react';
import {
	ActivityIndicator,
	type ColorValue,
	PixelRatio,
	Platform,
	Pressable,
	type PressableProps,
	type StyleProp,
	StyleSheet,
	Text,
	TextInput,
	type TextInputInstance,
	type TextInputProps,
	type TextProps,
	View,
	type ViewStyle,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Glyph } from '~/components/glyph';
import { tapFeedback } from '~/lib/haptics';
import { initials, useGround } from '~/lib/people';
import {
	BUTTON,
	type Colors,
	caret,
	FIELD,
	FONT,
	INK,
	RADIUS,
	TOUCH,
	useColors,
	useFaceRing,
	useScheme,
} from '~/lib/theme';
import { useAnnounce } from '~/lib/use-announce';

export type TypographyVariant =
	| 'display'
	| 'headline'
	| 'title'
	| 'card'
	| 'heading'
	| 'strong'
	| 'body'
	| 'meta'
	| 'amount';

/**
 * Android cuts a text at its own edge, and in the tight lines of a title that took the hook off a
 * ş or ç in the last line. The room is taken back, so nothing moves. It has to be whole pixels,
 * otherwise Android cuts at the text above it all the same.
 */
const HOOK = PixelRatio.roundToNearestPixel(6);
export const HOOK_ROOM =
	Platform.OS === 'android' ? { paddingBottom: HOOK, marginBottom: -HOOK } : null;

/**
 * Sizes of the raster: 44 for the one large sum, 28 titles, 24 card titles, 20 headings, 16 rows
 * and text, 14 details. `headline` is the serif of the pages outside the flat.
 */
const typography = StyleSheet.create({
	display: {
		fontFamily: FONT.semibold,
		fontSize: 44,
		lineHeight: 48,
		letterSpacing: -1.98,
		...HOOK_ROOM,
	},
	headline: {
		fontFamily: FONT.serif,
		fontSize: 40,
		lineHeight: 42,
		letterSpacing: -0.4,
		...HOOK_ROOM,
	},
	title: {
		fontFamily: FONT.semibold,
		fontSize: 28,
		lineHeight: 32,
		letterSpacing: -0.98,
		...HOOK_ROOM,
	},
	card: {
		fontFamily: FONT.semibold,
		fontSize: 24,
		lineHeight: 28,
		letterSpacing: -0.72,
		...HOOK_ROOM,
	},
	heading: {
		fontFamily: FONT.semibold,
		fontSize: 20,
		lineHeight: 25,
		letterSpacing: -0.44,
		...HOOK_ROOM,
	},
	strong: { fontFamily: FONT.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.22 },
	body: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 21, letterSpacing: -0.22 },
	meta: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 18 },
	amount: {
		fontFamily: FONT.semibold,
		fontSize: 16,
		lineHeight: 21,
		letterSpacing: -0.22,
	},
});

/**
 * Android grows a line height on a curve of its own and past `maxFontSizeMultiplier`. With large
 * system text, headings lost their lower edge and capped figures sank below their middle, so
 * there the font sets the line.
 */
const setsOwnLine = () => Platform.OS === 'android' && PixelRatio.getFontScale() > 1.3;

export function Typography({
	variant = 'body',
	color = 'foreground',
	style,
	...props
}: TextProps & { variant?: TypographyVariant; color?: keyof Colors }) {
	const colors = useColors();
	return (
		<Text
			// Figures stand next to text and must leave it room at the largest text sizes.
			{...(variant === 'amount' ? { maxFontSizeMultiplier: 1.5 } : {})}
			// Names stand in narrow columns, where Android would cut a long word anywhere.
			{...((props.numberOfLines ?? 1) > 1 ? { android_hyphenationFrequency: 'normal' } : {})}
			{...props}
			style={[
				typography[variant],
				{ color: colors[color] },
				style,
				props.allowFontScaling !== false && setsOwnLine() && { lineHeight: undefined },
			]}
		/>
	);
}

/**
 * A person as a coloured face with two letters, the colour and the letters of the web app's
 * `MemberAvatar`. Below 18 px there are no letters. Faces on a person's panel get a white ring.
 */
export function MemberAvatar({
	name,
	size = 28,
	ring,
}: {
	name: string;
	size?: number;
	/** Outline in the colour of the ground behind the face, such as the corner of a picture. */
	ring?: string;
}) {
	const { color, letter } = useGround(name);
	const faceRing = useFaceRing();
	const outline = ring ?? faceRing;
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				styles.round,
				{ width: size, height: size, backgroundColor: color },
				outline ? { boxShadow: `0 0 0 2px ${outline}` } : null,
			]}
		>
			{size >= 18 ? (
				<Text
					allowFontScaling={false}
					style={{
						color: letter,
						fontFamily: FONT.semibold,
						fontSize: Math.max(11, Math.round(size * 0.4)),
					}}
				>
					{initials(name)}
				</Text>
			) : null}
		</View>
	);
}

/** Every pressable surface answers the finger by shrinking a little, unless motion is reduced. */
export function Tappable({
	style,
	scale = 0.97,
	...props
}: Omit<PressableProps, 'style'> & {
	style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
	scale?: number;
}) {
	const reduced = useReducedMotion();
	return (
		<Pressable
			{...props}
			style={({ pressed }) => [
				typeof style === 'function' ? style({ pressed }) : style,
				pressed && !reduced ? { transform: [{ scale }] } : null,
			]}
		/>
	);
}

/** How long a press on an entry has to last to open what else can be done with it. */
export const LONG_PRESS_MS = 450;

/** Mona Sans asks for an underline a third of its size, which iOS leaves out: the edge stands in. */
export const underlined = (color: ColorValue) =>
	({ borderBottomWidth: 1, borderBottomColor: color }) as const;

/**
 * A row on the page, no box and no line around it: at least 52 high. The page keeps the 20 at
 * the side, so a row that starts with a 40 picture has its words at 72.
 */
export function Row({
	children,
	onPress,
	longPress,
	label,
	hint,
	checked,
	selected,
	disabled = false,
	style,
}: {
	children: ReactNode;
	onPress?: () => void;
	/** What a long press does; screen readers offer it as an action with this name. */
	longPress?: { label: string; onPress: () => void } | undefined;
	/** For screen readers, when the words of the row are not the name of what it does. */
	label?: string;
	hint?: string;
	/** Makes the row a switch in this position. */
	checked?: boolean;
	/** Whether it is the chosen one of a list. */
	selected?: boolean;
	disabled?: boolean;
	style?: StyleProp<ViewStyle>;
}) {
	const content = [styles.row, style];
	if (!onPress && !longPress) return <View style={content}>{children}</View>;
	return (
		<Tappable
			accessibilityRole={checked === undefined ? (onPress ? 'button' : undefined) : 'switch'}
			accessibilityState={{ checked, selected, disabled }}
			disabled={disabled}
			accessibilityLabel={label}
			accessibilityHint={hint}
			accessibilityActions={longPress ? [{ name: 'longpress', label: longPress.label }] : []}
			onAccessibilityAction={longPress?.onPress}
			onPress={onPress}
			onLongPress={longPress?.onPress}
			delayLongPress={LONG_PRESS_MS}
			scale={0.98}
			style={content}
		>
			{children}
		</Tappable>
	);
}

/** Larger system text takes more lines instead of losing the end of a name. */
export const nameLines = () => (PixelRatio.getFontScale() > 1 ? 4 : 2);

/** The words of a row: the name in 16, a second line in 14. */
export function RowWords({
	title,
	detail,
	detailLines,
	style,
}: {
	title: string;
	detail?: string | undefined;
	/** For a sentence that explains and has to be read to its end. */
	detailLines?: number;
	style?: StyleProp<ViewStyle>;
}) {
	const lines = nameLines();
	return (
		<View style={[{ flex: 1, minWidth: 0 }, style]}>
			<Typography variant="strong" numberOfLines={lines}>
				{title}
			</Typography>
			{detail ? (
				<Typography variant="meta" color="mutedForeground" numberOfLines={detailLines ?? lines}>
					{detail}
				</Typography>
			) : null}
		</View>
	);
}

type ButtonVariant =
	| 'primary'
	| 'dark'
	| 'secondary'
	| 'destructive'
	| 'destructiveSolid'
	| 'plain';

/**
 * A pill. `primary` is green, and white or dark on a coloured surface by the colours around it;
 * `dark` is the ink button for a person's colour. `large` is the 48 high main action of a form.
 */
export function Button({
	label,
	accessibilityLabel,
	onPress,
	busy = false,
	disabled = false,
	incomplete = false,
	selected,
	variant = 'primary',
	size = 'default',
	leading,
	style,
}: {
	label: string;
	/** Where the words of the button alone do not say what it acts on. */
	accessibilityLabel?: string;
	onPress: () => void;
	busy?: boolean;
	disabled?: boolean;
	/** Looks grey while something is missing, and a press still leads to it. */
	incomplete?: boolean;
	/** Set where a press turns something on and off. */
	selected?: boolean;
	variant?: ButtonVariant;
	size?: 'default' | 'large';
	/** A sign in front of the label. */
	leading?: ReactNode;
	style?: StyleProp<ViewStyle>;
}) {
	const colors = useColors();
	const dark = useScheme() === 'dark';
	const inactive = disabled || busy;
	const tones: Record<ButtonVariant, { ground: string; ink: string; pressed: string }> = {
		primary: { ground: colors.primary, ink: colors.primaryForeground, pressed: colors.primary },
		dark: { ground: INK, ink: '#ffffff', pressed: INK },
		secondary: { ground: colors.secondary, ink: colors.foreground, pressed: colors.accent },
		destructive: {
			ground: `${colors.destructive}${dark ? '33' : '1a'}`,
			ink: colors.destructiveText,
			pressed: `${colors.destructive}${dark ? '4d' : '33'}`,
		},
		destructiveSolid: {
			ground: colors.destructive,
			ink: dark ? colors.background : '#ffffff',
			pressed: colors.destructive,
		},
		plain: { ground: 'transparent', ink: colors.foreground, pressed: colors.secondary },
	};
	const tone = tones[variant];
	// A green button that cannot be pressed yet is grey, as on the web; the other variants only fade.
	const grey = (disabled || incomplete) && variant === 'primary';
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled: inactive, busy, selected }}
			disabled={inactive}
			hitSlop={{ top: 2, bottom: 2 }}
			onPress={onPress}
			style={({ pressed }) => [
				styles.button,
				size === 'large' && { minHeight: FIELD, paddingHorizontal: 24 },
				{ backgroundColor: grey ? colors.secondary : pressed ? tone.pressed : tone.ground },
				disabled && !grey && { opacity: 0.5 },
				style,
			]}
		>
			{/* Hidden and not gone while busy, so the pill keeps its width. */}
			<View style={[styles.buttonContent, busy && { opacity: 0 }]}>
				{leading}
				<Text
					numberOfLines={3}
					style={[
						size === 'large' ? typography.strong : styles.buttonLabel,
						{
							color: grey ? colors.mutedForeground : tone.ink,
							textAlign: 'center',
							flexShrink: 1,
						},
						setsOwnLine() && { lineHeight: undefined },
					]}
				>
					{label}
				</Text>
			</View>
			{busy ? <ActivityIndicator color={tone.ink} style={StyleSheet.absoluteFill} /> : null}
		</Tappable>
	);
}

/** One of a few answers of a form, the chosen one in green. */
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

/** The round main action of a page, bottom right above the tab bar. */
export function AddButton({
	label,
	onPress,
	size = ROUND_MAIN,
}: {
	label: string;
	onPress: () => void;
	size?: number;
}) {
	const colors = useColors();
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={label}
			hitSlop={0}
			onPress={onPress}
			style={[
				styles.round,
				size === ROUND_MAIN && styles.float,
				{ width: size, height: size, backgroundColor: colors.primary },
			]}
		>
			<Glyph
				name="plus"
				size={Math.round(size * 0.43)}
				color={colors.primaryForeground}
				strokeWidth={2.2}
			/>
		</Tappable>
	);
}

/** Size of the round main action: the height of the tab bar's capsule on the web. */
export const ROUND_MAIN = 56;

/** The round close button of sheets: 44, on the neutral grey. */
export function CloseButton({ label, onPress }: { label: string; onPress: () => void }) {
	const colors = useColors();
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={onPress}
			style={[styles.round, { width: TOUCH, height: TOUCH, backgroundColor: colors.secondary }]}
		>
			<Glyph name="close" size={20} color={colors.foreground} />
		</Tappable>
	);
}

/** 48 high, 16 text, on the neutral grey; a focus or an error draws the outline. */
export function Field({
	label,
	hint,
	error,
	style,
	ref,
	onFocus,
	onBlur,
	...props
}: TextInputProps & {
	label: string;
	hint?: string | undefined;
	/** What is wrong with this field; takes the place of the hint. */
	error?: string | null;
	ref?: Ref<TextInputInstance>;
}) {
	const colors = useColors();
	const [focused, setFocused] = useState(false);
	return (
		<View style={{ gap: 8 }}>
			<Typography variant="meta" color="mutedForeground">
				{label}
			</Typography>
			<TextInput
				ref={ref}
				accessibilityLabel={label}
				accessibilityHint={error ?? hint}
				placeholderTextColor={colors.mutedForeground}
				{...caret(colors.foreground)}
				{...props}
				onFocus={(event) => {
					setFocused(true);
					onFocus?.(event);
				}}
				onBlur={(event) => {
					setFocused(false);
					onBlur?.(event);
				}}
				style={[
					styles.input,
					{
						color: colors.foreground,
						backgroundColor: colors.secondary,
						borderColor: error ? colors.destructive : focused ? colors.ring : 'transparent',
					},
					style,
				]}
			/>
			{error ? (
				<ErrorText>{error}</ErrorText>
			) : hint ? (
				<Typography variant="meta" color="mutedForeground">
					{hint}
				</Typography>
			) : null}
		</View>
	);
}

/** A quiet name above a group of choices, the same in every form. */
export function Labelled({ label, children }: { label: string; children: ReactNode }) {
	return (
		<View style={{ gap: 8 }}>
			<Typography variant="meta" color="mutedForeground">
				{label}
			</Typography>
			{children}
		</View>
	);
}

/** A text that appears on its own, so the screen reader says it. */
export function Spoken({
	children,
	...props
}: Omit<ComponentProps<typeof Typography>, 'children'> & { children: string }) {
	useAnnounce(children, true);
	return (
		<Typography accessibilityRole="alert" {...props}>
			{children}
		</Typography>
	);
}

export function ErrorText({ children }: { children: string | null }) {
	return children ? (
		<Spoken variant="meta" color="destructiveText">
			{children}
		</Spoken>
	) : null;
}

const styles = StyleSheet.create({
	round: { flexShrink: 0, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
	float: { boxShadow: '0 1px 2px rgba(23,24,26,0.06), 0 4px 16px rgba(23,24,26,0.09)' },
	row: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		minHeight: 52,
		paddingVertical: 6,
	},
	chip: {
		justifyContent: 'center',
		minHeight: BUTTON,
		paddingHorizontal: 16,
		borderRadius: BUTTON / 2,
	},
	button: {
		minHeight: BUTTON,
		borderRadius: 999,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 16,
		paddingVertical: 6,
	},
	buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
	buttonLabel: { fontFamily: FONT.semibold, fontSize: 14, lineHeight: 18 },
	input: {
		minHeight: FIELD,
		borderRadius: RADIUS.control,
		borderCurve: 'continuous',
		paddingHorizontal: 16,
		borderWidth: 2,
		fontFamily: FONT.regular,
		fontSize: 16,
		// iOS reuses the native view of the large amount field, and without values of its own the
		// placeholder keeps the letter spacing and line height from there.
		letterSpacing: 0,
		lineHeight: 21,
	},
});
