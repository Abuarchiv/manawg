import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import { Card, DISC, DISC_INSET, Row } from '~/components/ui';
import { useColors } from '~/lib/theme';

const WIDTHS = ['62%', '48%', '70%', '54%', '40%'] as const;

/** The outline of a list while its first answer is on the way, so nothing jumps when it arrives. */
export function ListSkeleton() {
	const colors = useColors();
	const reducedMotion = useReducedMotion();
	const opacity = useSharedValue(1);

	useEffect(() => {
		if (reducedMotion) return;
		opacity.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true);
	}, [opacity, reducedMotion]);

	const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
	const bar = { backgroundColor: colors.muted };
	return (
		<Animated.View
			style={pulse}
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<Card>
				{WIDTHS.map((width, index) => (
					<Row key={width} first={index === 0} inset={DISC_INSET}>
						<View style={[styles.disc, bar]} />
						<View style={{ flex: 1, gap: 8 }}>
							<View style={[styles.line, bar, { width }]} />
							<View style={[styles.line, bar, { width: '30%', height: 10 }]} />
						</View>
					</Row>
				))}
			</Card>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	disc: { width: DISC, height: DISC, borderRadius: DISC / 2 },
	line: { height: 14, borderRadius: 7 },
});
