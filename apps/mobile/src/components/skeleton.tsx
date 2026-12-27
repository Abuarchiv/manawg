import { type ReactNode, useEffect } from 'react';
import { type DimensionValue, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import { Row } from '~/components/ui';
import { FACE, RADIUS, useColors } from '~/lib/theme';

/** Fades its shapes in and out while the first answer is on the way. */
function Pulse({ children }: { children: ReactNode }) {
	const reducedMotion = useReducedMotion();
	const opacity = useSharedValue(1);
	useEffect(() => {
		if (reducedMotion) return;
		opacity.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true);
	}, [opacity, reducedMotion]);
	const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
	return (
		<Animated.View
			style={[{ gap: 20 }, pulse]}
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			{children}
		</Animated.View>
	);
}

function Shape({
	width,
	height,
	radius = height / 2,
}: {
	width: DimensionValue;
	height: number;
	radius?: number;
}) {
	const colors = useColors();
	return (
		<View style={{ width, height, borderRadius: radius, backgroundColor: colors.secondary }} />
	);
}

/** The large surface of a page. */
function Lead() {
	return <Shape width="100%" height={120} radius={RADIUS.card} />;
}

function Rows({ widths }: { widths: DimensionValue[] }) {
	return (
		<View>
			{widths.map((width) => (
				<Row key={String(width)}>
					<Shape width={FACE.row} height={FACE.row} radius={RADIUS.control} />
					<View style={{ flex: 1, gap: 8 }}>
						<Shape width={width} height={14} />
						<Shape width="30%" height={10} />
					</View>
				</Row>
			))}
		</View>
	);
}

export function HomeSkeleton() {
	return (
		<Pulse>
			<Lead />
			<Rows widths={['48%', '62%', '54%']} />
		</Pulse>
	);
}

export function ShoppingSkeleton() {
	return (
		<Pulse>
			{['top', 'bottom'].map((line) => (
				<View key={line} style={{ flexDirection: 'row', gap: 12 }}>
					{['a', 'b', 'c'].map((tile) => (
						<View key={tile} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
							<Shape width={80} height={80} radius={RADIUS.card} />
							<Shape width="50%" height={12} />
						</View>
					))}
				</View>
			))}
		</Pulse>
	);
}

export function ChoresSkeleton() {
	return (
		<Pulse>
			<Shape width="100%" height={40} radius={RADIUS.card} />
			<Lead />
			<View style={{ gap: 12 }}>
				<Shape width="34%" height={18} />
				<Rows widths={['52%', '44%', '58%']} />
			</View>
		</Pulse>
	);
}

export function ExpensesSkeleton() {
	return (
		<Pulse>
			<Lead />
			<View style={{ gap: 12 }}>
				<Shape width="42%" height={18} />
				<Rows widths={['52%', '44%', '60%']} />
			</View>
		</Pulse>
	);
}
