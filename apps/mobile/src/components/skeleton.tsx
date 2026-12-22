import { type ReactNode, useEffect } from 'react';
import { type DimensionValue, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';
import { Card, DISC, DISC_INSET, Row } from '~/components/ui';
import { GUTTER, useColors } from '~/lib/theme';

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
			style={[{ gap: 28 }, pulse]}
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
	return <View style={{ width, height, borderRadius: radius, backgroundColor: colors.muted }} />;
}

function Rows({ widths }: { widths: DimensionValue[] }) {
	return (
		<Card>
			{widths.map((width, index) => (
				<Row key={String(width)} first={index === 0} inset={DISC_INSET}>
					<Shape width={DISC} height={DISC} />
					<View style={{ flex: 1, gap: 8 }}>
						<Shape width={width} height={14} />
						<Shape width="30%" height={10} />
					</View>
				</Row>
			))}
		</Card>
	);
}

export function HomeSkeleton() {
	return (
		<Pulse>
			<View style={{ gap: 16 }}>
				<View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 28 }}>
					{['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((day) => (
						<Shape key={day} width={40} height={40} />
					))}
				</View>
				<Rows widths={['48%', '62%', '54%']} />
			</View>
			<View style={{ flexDirection: 'row', gap: 12 }}>
				{['left', 'right'].map((side) => (
					<Card key={side} style={{ flex: 1, padding: 16, gap: 16 }}>
						<Shape width="60%" height={12} />
						<Shape width="75%" height={28} radius={8} />
						<Shape width="50%" height={12} />
					</Card>
				))}
			</View>
		</Pulse>
	);
}

export function ShoppingSkeleton() {
	return (
		<Pulse>
			<Card>
				{(['44%', '32%', '56%', '38%', '50%', '28%'] as const).map((width, index) => (
					<Row key={width} first={index === 0} inset={GUTTER + 40} style={{ minHeight: 52 }}>
						<Shape width={28} height={28} />
						<Shape width={width} height={14} />
					</Row>
				))}
			</Card>
		</Pulse>
	);
}

export function ChoresSkeleton() {
	return (
		<Pulse>
			<View style={{ gap: 12 }}>
				<Shape width="34%" height={18} />
				<Rows widths={['48%', '60%']} />
			</View>
			<View style={{ gap: 12 }}>
				<Shape width="42%" height={18} />
				<Rows widths={['52%', '44%', '58%']} />
			</View>
		</Pulse>
	);
}

export function ExpensesSkeleton() {
	return (
		<Pulse>
			<View style={{ gap: 16 }}>
				<Shape width="28%" height={14} />
				<Shape width="58%" height={44} radius={12} />
				<Rows widths={['36%', '30%']} />
			</View>
			<Rows widths={['52%', '44%', '60%']} />
		</Pulse>
	);
}
