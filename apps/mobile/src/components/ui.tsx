import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode, Ref } from 'react';
import {
	ActivityIndicator,
	Pressable,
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
import { initials, memberTint } from '~/lib/member-tint';
import { type Colors, RADIUS, TOUCH, useColors, useScheme } from '~/lib/theme';

type TypographyVariant = 'title' | 'heading' | 'body' | 'meta' | 'amount';

export function Typography({
	variant = 'body',
	color = 'foreground',
	style,
	...props
}: TextProps & { variant?: TypographyVariant; color?: keyof Colors }) {
	const colors = useColors();
	return <Text {...props} style={[typography[variant], { color: colors[color] }, style]} />;
}

export function Icon({
	name,
	size = 20,
	color = 'foreground',
}: {
	name: SymbolViewProps['name'];
	size?: number;
	color?: keyof Colors;
}) {
	const colors = useColors();
	return <SymbolView name={name} size={size} tintColor={colors[color]} />;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
	const colors = useColors();
	return (
		<View
			style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }, style]}
		>
			{children}
		</View>
	);
}

/** A row inside a card; the hairline above every row but the first separates them. */
export function Row({
	children,
	first = false,
	style,
}: {
	children: ReactNode;
	first?: boolean;
	style?: StyleProp<ViewStyle>;
}) {
	const colors = useColors();
	return (
		<View
			style={[
				styles.row,
				!first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
				style,
			]}
		>
			{children}
		</View>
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
	variant?: 'primary' | 'outline' | 'plain';
}) {
	const colors = useColors();
	const primary = variant === 'primary';
	const inactive = disabled || busy;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityState={{ disabled: inactive, busy }}
			disabled={inactive}
			onPress={onPress}
			style={({ pressed }) => [
				styles.button,
				primary && { backgroundColor: colors.primary },
				variant === 'outline' && { borderWidth: 1, borderColor: colors.border },
				{ opacity: inactive ? 0.5 : pressed ? 0.8 : 1 },
			]}
		>
			{busy ? (
				<ActivityIndicator color={primary ? colors.primaryForeground : colors.foreground} />
			) : (
				<Typography
					color={primary ? 'primaryForeground' : 'foreground'}
					style={{ fontWeight: '600', textAlign: 'center' }}
				>
					{label}
				</Typography>
			)}
		</Pressable>
	);
}

export function Field({
	label,
	style,
	ref,
	...props
}: TextInputProps & { label: string; ref?: Ref<TextInputInstance> }) {
	const colors = useColors();
	return (
		<View style={{ gap: 6 }}>
			<Typography variant="meta" style={{ fontWeight: '500' }}>
				{label}
			</Typography>
			<TextInput
				ref={ref}
				accessibilityLabel={label}
				placeholderTextColor={colors.mutedForeground}
				{...props}
				style={[
					styles.input,
					{ borderColor: colors.input, color: colors.foreground, backgroundColor: colors.card },
					style,
				]}
			/>
		</View>
	);
}

/** A single or multiple choice shown as wrapping pills. */
export function Chip({
	label,
	selected,
	onPress,
	role = 'radio',
}: {
	label: string;
	selected: boolean;
	onPress: () => void;
	role?: 'radio' | 'checkbox';
}) {
	const colors = useColors();
	return (
		<Pressable
			accessibilityRole={role}
			accessibilityState={{ checked: selected }}
			onPress={onPress}
			hitSlop={4}
			style={[
				styles.chip,
				{
					backgroundColor: selected ? colors.primary : colors.card,
					borderColor: selected ? colors.primary : colors.border,
				},
			]}
		>
			<Typography
				variant="meta"
				color={selected ? 'primaryForeground' : 'foreground'}
				style={{ fontWeight: '500' }}
			>
				{label}
			</Typography>
		</Pressable>
	);
}

export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
	const tint = memberTint(name, useScheme());
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={{
				width: size,
				height: size,
				borderRadius: size / 2,
				borderWidth: 1,
				alignItems: 'center',
				justifyContent: 'center',
				backgroundColor: tint.background,
				borderColor: tint.border,
			}}
		>
			<Text
				allowFontScaling={false}
				style={{ color: tint.text, fontWeight: '500', fontSize: Math.round(size * 0.4) }}
			>
				{initials(name)}
			</Text>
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
	title: { fontSize: 26, lineHeight: 32, fontWeight: '600', letterSpacing: -0.4 },
	heading: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
	body: { fontSize: 16, lineHeight: 22 },
	meta: { fontSize: 13, lineHeight: 18 },
	amount: { fontSize: 15, lineHeight: 20, fontWeight: '500', fontVariant: ['tabular-nums'] },
});

const styles = StyleSheet.create({
	card: { borderRadius: RADIUS.card, borderWidth: 1, overflow: 'hidden' },
	row: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		minHeight: 56,
		paddingHorizontal: 14,
		paddingVertical: 8,
	},
	button: {
		minHeight: TOUCH + 4,
		borderRadius: RADIUS.control,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 16,
		paddingVertical: 10,
	},
	input: {
		minHeight: TOUCH + 4,
		borderWidth: 1,
		borderRadius: RADIUS.control,
		paddingHorizontal: 12,
		fontSize: 16,
	},
	chip: {
		minHeight: 36,
		justifyContent: 'center',
		borderWidth: 1,
		borderRadius: 18,
		paddingHorizontal: 14,
		paddingVertical: 6,
	},
});
