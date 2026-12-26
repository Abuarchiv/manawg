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
import { useColors } from '~/lib/theme';

const CHECK_SIZE = 28;

/** An empty ring that fills with the brand green when ticked; the tick lands with a small overshoot. */
export function CheckCircle({ checked }: { checked: boolean }) {
	const colors = useColors();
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
				{ borderColor: checked ? 'transparent' : colors.input, backgroundColor: colors.background },
			]}
		>
			<Animated.View style={[styles.fill, { backgroundColor: colors.brand }, fill]}>
				<Glyph name="check" size={17} color={colors.onBrand} strokeWidth={3} />
			</Animated.View>
		</View>
	);
}

const styles = StyleSheet.create({
	ring: {
		width: CHECK_SIZE,
		height: CHECK_SIZE,
		borderRadius: CHECK_SIZE / 2,
		borderWidth: 1.5,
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
