import { createContext, type ReactNode, use, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

/** Narrowest a person gets before large text takes a column away. */
const MIN_TILE = 66;

const TileWidth = createContext<number | undefined>(undefined);

/** The width of one person in the grid around it. */
export const useFaceTile = () => use(TileWidth);

/** People across the width of the page, in as many columns as their names leave room for. */
export function FaceGrid({
	count,
	children,
	...props
}: {
	count: number;
	children: ReactNode;
	accessibilityRole?: 'radiogroup' | 'list';
	accessibilityLabel?: string;
}) {
	const { width: screen, fontScale } = useWindowDimensions();
	const [width, setWidth] = useState(screen - 40);
	const columns = Math.max(
		1,
		Math.min(count, Math.floor(width / (MIN_TILE * Math.max(1, fontScale)))),
	);
	return (
		<TileWidth value={Math.floor(width / columns)}>
			<View
				{...props}
				onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
				style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}
			>
				{children}
			</View>
		</TileWidth>
	);
}
