import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withSpring,
	withTiming,
} from 'react-native-reanimated';
import { Glyph } from '~/components/glyph';
import { strokeColor } from '~/lib/people';
import { useColors, useScheme } from '~/lib/theme';

export const CHECK_SIZE = 28;

/**
 * The ring that fills in the colour of whoever ticks it; the tick lands with a small overshoot.
 * `strong` marks the rings the signed-in person is meant to tick.
 */
export function CheckCircle({
	checked,
	color,
	strong = false,
}: {
	checked: boolean;
	color: string;
	strong?: boolean;
}) {
	const colors = useColors();
	const scheme = useScheme();
	const reducedMotion = useReducedMotion();
	const progress = useSharedValue(checked ? 1 : 0);

	useEffect(() => {
		const target = checked ? 1 : 0;
		progress.value =
			checked && !reducedMotion
				? withSpring(target, { damping: 12, stiffness: 260 })
				: withTiming(target, { duration: reducedMotion ? 0 : 120 });
	}, [checked, progress, reducedMotion]);

	const fill = useAnimatedStyle(() => ({
		opacity: Math.min(1, progress.value),
		transform: [{ scale: progress.value }],
	}));

	return (
		<View
			style={[
				styles.ring,
				{
					borderWidth: strong ? 2.5 : 1.5,
					borderColor: checked ? 'transparent' : strong ? strokeColor(color, scheme) : colors.ring,
				},
			]}
		>
			<Animated.View style={[styles.fill, { backgroundColor: color }, fill]}>
				<Glyph name="check" size={17} color="#ffffff" />
			</Animated.View>
		</View>
	);
}

const styles = StyleSheet.create({
	ring: {
		width: CHECK_SIZE,
		height: CHECK_SIZE,
		borderRadius: CHECK_SIZE / 2,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
	},
	fill: {
		width: CHECK_SIZE,
		height: CHECK_SIZE,
		borderRadius: CHECK_SIZE / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
});
