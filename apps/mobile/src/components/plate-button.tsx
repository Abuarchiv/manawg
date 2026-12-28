import { useState } from 'react';
import { ActivityIndicator, type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Tappable } from '~/components/ui';
import { FIELD, FONT, useColors } from '~/lib/theme';

/** Radius of the scooped corners, and how far inside the fine line runs. */
const SCOOP = 10;
const INSET = 3;

/** A rectangle whose four corners are cut by quarter circles around the corner point. */
function plate(width: number, height: number, inset: number, radius: number) {
	// Where a circle of `radius` around the corner meets the edge that runs `inset` inside.
	const run = Math.sqrt(radius * radius - inset * inset);
	const right = width - inset;
	const bottom = height - inset;
	return [
		`M${inset + run} ${inset}`,
		`H${width - inset - run}`,
		`A${radius} ${radius} 0 0 0 ${right} ${inset + run}`,
		`V${height - inset - run}`,
		`A${radius} ${radius} 0 0 0 ${width - inset - run} ${bottom}`,
		`H${inset + run}`,
		`A${radius} ${radius} 0 0 0 ${inset} ${height - inset - run}`,
		`V${inset + run}`,
		`A${radius} ${radius} 0 0 0 ${inset + run} ${inset}`,
		'Z',
	].join('');
}

/**
 * The main button of the pages outside the flat, the engraved plate of the website: a green
 * square with four scooped corners, and a fine line inside while it is pressed. Inside the flat
 * buttons are pills.
 */
export function PlateButton({
	label,
	onPress,
	busy = false,
	disabled = false,
}: {
	label: string;
	onPress: () => void;
	busy?: boolean;
	disabled?: boolean;
}) {
	const colors = useColors();
	const [size, setSize] = useState({ width: 0, height: 0 });
	const inactive = disabled || busy;
	const onLayout = ({ nativeEvent }: LayoutChangeEvent) => setSize(nativeEvent.layout);
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled: inactive, busy }}
			disabled={inactive}
			onLayout={onLayout}
			onPress={onPress}
			scale={0.98}
			style={[styles.plate, disabled && { opacity: 0.5 }]}
		>
			{({ pressed }) => (
				<>
					{size.width > 0 ? (
						<Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
							<Path d={plate(size.width, size.height, 0, SCOOP)} fill={colors.primary} />
							{pressed ? (
								<Path
									d={plate(size.width, size.height, INSET, SCOOP + INSET)}
									fill="none"
									stroke={colors.primaryForeground}
									strokeWidth={1}
								/>
							) : null}
						</Svg>
					) : null}
					<View style={styles.label}>
						{busy ? (
							<ActivityIndicator color={colors.primaryForeground} />
						) : (
							<Text
								style={{
									fontFamily: FONT.semibold,
									fontSize: 16,
									lineHeight: 21,
									color: colors.primaryForeground,
									textAlign: 'center',
								}}
							>
								{label}
							</Text>
						)}
					</View>
				</>
			)}
		</Tappable>
	);
}

const styles = StyleSheet.create({
	plate: { minHeight: FIELD, justifyContent: 'center', paddingHorizontal: 26, paddingVertical: 8 },
	label: { alignItems: 'center', justifyContent: 'center' },
});
