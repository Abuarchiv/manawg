import { useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import type { Thing as ThingName } from '@/shared/things';
import { Thing } from '~/components/thing';
import { Tappable, Typography } from '~/components/ui';
import { RADIUS, useColors } from '~/lib/theme';

/**
 * The way to a page behind this one: its name, what is there now, and up to three of its things
 * standing together, looking out over the top edge.
 */
export function PlaceStrip({
	title,
	detail,
	things,
	onPress,
}: {
	title: string;
	detail: string;
	things: readonly ThingName[];
	onPress: () => void;
}) {
	const colors = useColors();
	const [width, setWidth] = useState(360);
	const shown = things.slice(0, width < 288 ? 2 : 3);
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={`${title}. ${detail}`}
			onPress={onPress}
			scale={0.98}
			onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
			style={{
				flexDirection: 'row',
				alignItems: 'center',
				gap: 16,
				marginTop: 8,
				paddingVertical: 8,
				paddingHorizontal: 16,
				borderRadius: RADIUS.card,
				borderCurve: 'continuous',
				backgroundColor: colors.secondary,
			}}
		>
			<View style={{ flex: 1, minWidth: 0, gap: 2 }}>
				<Typography variant="strong">{title}</Typography>
				<Typography variant="meta" color="mutedForeground" numberOfLines={3}>
					{detail}
				</Typography>
			</View>
			{width >= 224 ? (
				<View
					accessibilityElementsHidden
					importantForAccessibility="no-hide-descendants"
					style={{ flexDirection: 'row', alignItems: 'flex-end', height: 64, marginTop: -20 }}
				>
					{shown.map((thing, index) => (
						<View key={thing} style={index ? { marginLeft: -8 } : null}>
							<Thing thing={thing} box={64} />
						</View>
					))}
				</View>
			) : null}
		</Tappable>
	);
}
