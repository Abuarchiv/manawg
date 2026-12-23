import { type ReactNode, type Ref, useState } from 'react';
import {
	ActivityIndicator,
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
import { Glyph, type GlyphName } from '~/components/glyph';
import { initials } from '~/lib/people';
import { type Colors, FONT, GUTTER, RADIUS, TOUCH, useColors } from '~/lib/theme';

type TypographyVariant =
	| 'display'
	| 'title'
	| 'figure'
	| 'heading'
	| 'strong'
	| 'body'
	| 'meta'
	| 'amount';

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

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
	const colors = useColors();
	return <View style={[styles.card, { backgroundColor: colors.card }, style]}>{children}</View>;
}

/**
 * A row inside a card. The hairline starts at the text, not at the icon, so the icons read as one
 * column; `inset` is the width in front of the text.
 */
export function Row({
	children,
	first = false,
	inset = GUTTER,
	style,
}: {
	children: ReactNode;
	first?: boolean;
	inset?: number;
	style?: StyleProp<ViewStyle>;
}) {
	const colors = useColors();
	return (
		<View style={[styles.row, style]}>
			{first ? null : (
				<View style={[styles.hairline, { left: inset, backgroundColor: colors.border }]} />
			)}
			{children}
		</View>
	);
}

export const DISC = 40;
/** `inset` of rows that start with a `Disc` or an `Avatar` of the same size. */
export const DISC_INSET = GUTTER + DISC + 12;

/** An icon on a person's colour: what it is and whose it is in one mark. */
export function Disc({
	glyph,
	color,
	size = DISC,
}: {
	glyph: GlyphName;
	color: string;
	size?: number;
}) {
	return (
		<View style={[styles.disc, { width: size, height: size, backgroundColor: color }]}>
			<Glyph name={glyph} size={Math.round(size * 0.55)} color="#ffffff" />
		</View>
	);
}

export function Avatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[styles.disc, { width: size, height: size, backgroundColor: color }]}
		>
			<Text
				allowFontScaling={false}
				style={{ color: '#ffffff', fontFamily: FONT.bold, fontSize: Math.round(size * 0.42) }}
			>
				{initials(name)}
			</Text>
		</View>
	);
}

/** A row that can be tapped: the whole row lights up, the way system lists do it. */
export function RowPressable({
	style,
	...props
}: PressableProps & { style?: StyleProp<ViewStyle> }) {
	const colors = useColors();
	return (
		<Pressable
			unstable_pressDelay={60}
			android_ripple={{ color: colors.border, foreground: true }}
			{...props}
			style={({ pressed }) => [
				pressed && Platform.OS !== 'android' ? { backgroundColor: colors.muted } : null,
				style,
			]}
		/>
	);
}

/** Every other tappable surface answers the finger the same way. */
export function Tappable({ style, ...props }: PressableProps & { style?: StyleProp<ViewStyle> }) {
	return (
		<Pressable {...props} style={({ pressed }) => [style, pressed ? { opacity: 0.6 } : null]} />
	);
}

export function Button({
	label,
	onPress,
	busy = false,
	disabled = false,
	variant = 'primary',
}: {
	label: string;
	onPress: () => void;
	busy?: boolean;
	disabled?: boolean;
	variant?: 'primary' | 'secondary' | 'plain';
}) {
	const colors = useColors();
	const primary = variant === 'primary';
	const inactive = disabled || busy;
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityState={{ disabled: inactive, busy }}
			disabled={inactive}
			onPress={onPress}
			style={[
				styles.button,
				primary && { backgroundColor: colors.accent },
				variant === 'secondary' && { backgroundColor: colors.muted },
				disabled && { opacity: 0.45 },
			]}
		>
			{busy ? (
				<ActivityIndicator color={primary ? colors.accentForeground : colors.foreground} />
			) : (
				<Typography
					variant="strong"
					color={primary ? 'accentForeground' : 'foreground'}
					style={{ textAlign: 'center' }}
				>
					{label}
				</Typography>
			)}
		</Tappable>
	);
}

/** The round main action in a screen's header. */
export function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
	const colors = useColors();
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={onPress}
			style={[styles.disc, { width: TOUCH, height: TOUCH, backgroundColor: colors.accent }]}
		>
			<Glyph name="plus" size={22} color={colors.accentForeground} />
		</Tappable>
	);
}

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
			<Typography variant="meta" style={{ fontFamily: FONT.semibold }}>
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
						backgroundColor: colors.muted,
						borderColor: error ? colors.destructive : focused ? colors.foreground : 'transparent',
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

export function ErrorText({ children }: { children: string | null }) {
	if (!children) return null;
	return (
		<Typography accessibilityRole="alert" variant="meta" color="destructiveText">
			{children}
		</Typography>
	);
}

const typography = StyleSheet.create({
	display: {
		fontFamily: FONT.heavy,
		fontSize: 52,
		lineHeight: 58,
		letterSpacing: -1.6,
	},
	title: { fontFamily: FONT.heavy, fontSize: 32, lineHeight: 38, letterSpacing: -0.7 },
	figure: {
		fontFamily: FONT.heavy,
		fontSize: 28,
		lineHeight: 34,
		letterSpacing: -0.6,
	},
	heading: { fontFamily: FONT.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
	strong: { fontFamily: FONT.semibold, fontSize: 17, lineHeight: 22 },
	body: { fontFamily: FONT.regular, fontSize: 17, lineHeight: 23 },
	meta: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 19 },
	amount: {
		fontFamily: FONT.semibold,
		fontSize: 17,
		lineHeight: 22,
		fontVariant: ['tabular-nums'],
	},
});

const styles = StyleSheet.create({
	card: { borderRadius: RADIUS.card, borderCurve: 'continuous', overflow: 'hidden' },
	row: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		minHeight: 64,
		paddingHorizontal: GUTTER,
		paddingVertical: 10,
	},
	hairline: { position: 'absolute', top: 0, right: 0, height: StyleSheet.hairlineWidth },
	disc: { flexShrink: 0, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
	button: {
		minHeight: 52,
		borderRadius: RADIUS.control,
		borderCurve: 'continuous',
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 20,
		paddingVertical: 12,
	},
	input: {
		minHeight: 52,
		borderRadius: RADIUS.control,
		borderCurve: 'continuous',
		paddingHorizontal: 14,
		borderWidth: 2,
		fontFamily: FONT.regular,
		fontSize: 17,
		// iOS reuses the native view of the large amount field, and without values of its own the
		// placeholder keeps the letter spacing and line height from there.
		letterSpacing: 0,
		lineHeight: 22,
	},
});
