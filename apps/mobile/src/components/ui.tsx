import { type ReactNode, type Ref, useState } from 'react';
import {
	ActivityIndicator,
	type ColorValue,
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
import { initials, useGround } from '~/lib/people';
import {
	BUTTON,
	type Colors,
	FIELD,
	FONT,
	INK,
	RADIUS,
	TOUCH,
	useColors,
	useFaceRing,
	useScheme,
} from '~/lib/theme';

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
 * Sizes of the raster: 44 for the one large sum, 28 titles, 24 card titles, 20 headings, 16 rows
 * and text, 14 details. `headline` is the serif of the pages outside the flat.
 */
const typography = StyleSheet.create({
	display: {
		fontFamily: FONT.semibold,
		fontSize: 44,
		lineHeight: 48,
		letterSpacing: -1.98,
	},
	headline: { fontFamily: FONT.serif, fontSize: 40, lineHeight: 42, letterSpacing: -0.4 },
	title: { fontFamily: FONT.semibold, fontSize: 28, lineHeight: 32, letterSpacing: -0.98 },
	card: { fontFamily: FONT.semibold, fontSize: 24, lineHeight: 28, letterSpacing: -0.72 },
	heading: { fontFamily: FONT.semibold, fontSize: 20, lineHeight: 25, letterSpacing: -0.44 },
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
			{...props}
			style={[typography[variant], { color: colors[color] }, style]}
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

/** The words of a row: the name in 16, a second line in 14. */
export function RowWords({
	title,
	detail,
	style,
}: {
	title: string;
	detail?: string | undefined;
	style?: StyleProp<ViewStyle>;
}) {
	return (
		<View style={[{ flex: 1, minWidth: 0 }, style]}>
			<Typography variant="strong" numberOfLines={2}>
				{title}
			</Typography>
			{detail ? (
				<Typography variant="meta" color="mutedForeground" numberOfLines={2}>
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
			accessibilityState={{ disabled: inactive, busy }}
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
			{busy ? (
				<ActivityIndicator color={tone.ink} />
			) : (
				<>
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
						]}
					>
						{label}
					</Text>
				</>
			)}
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
				selectionColor={colors.foreground}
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

export function ErrorText({ children }: { children: string | null }) {
	if (!children) return null;
	return (
		<Typography accessibilityRole="alert" variant="meta" color="destructiveText">
			{children}
		</Typography>
	);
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
	button: {
		minHeight: BUTTON,
		borderRadius: 999,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		paddingHorizontal: 16,
		paddingVertical: 6,
	},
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
