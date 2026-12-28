import { createContext, type ReactNode, use, useState } from 'react';
import { type LayoutChangeEvent, useWindowDimensions, View } from 'react-native';
import { GroceryPhoto } from '~/components/grocery-photo';
import { LONG_PRESS_MS, Tappable, Typography } from '~/components/ui';
import { FONT, GUTTER, RADIUS, useColors } from '~/lib/theme';

const GAP_X = 8;
const GAP_Y = 12;
/** Narrowest a tile gets before large text takes a column away. */
const MIN_TILE = 88;
/** Optical size of the photo in a tile. */
const PHOTO_BOX = 80;
/** A single column is no taller than a tile of three. */
const MAX_HEIGHT = 96;

const GridContext = createContext(0);

/** Three tiles across the page; with large text there are fewer, so a name does not break. */
export function ShoppingGrid({ children }: { children: ReactNode }) {
	const window = useWindowDimensions();
	const [width, setWidth] = useState(window.width - 2 * GUTTER);
	const columns = Math.max(
		1,
		Math.min(3, Math.floor((width + GAP_X) / (MIN_TILE * Math.max(1, window.fontScale) + GAP_X))),
	);
	const tile = Math.floor((width - GAP_X * (columns - 1)) / columns);
	return (
		<GridContext value={tile}>
			<View
				onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
				style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP_X, rowGap: GAP_Y }}
			>
				{children}
			</View>
		</GridContext>
	);
}

/**
 * A grocery as a picture with its name centred below. The corners carry what the picture needs:
 * a face at the bottom left, a check or a plus at the right. A ticked tile turns green.
 */
export function Tile({
	name,
	detail,
	ticked = false,
	struck = false,
	face,
	corner,
	label,
	hint,
	state,
	actions,
	onAction,
	disabled = false,
	onPress,
	onLongPress,
}: {
	name: string;
	detail?: string | undefined;
	ticked?: boolean;
	struck?: boolean;
	face?: ReactNode;
	corner: ReactNode;
	label: string;
	hint?: string;
	state?: { checked: boolean; busy: boolean };
	actions?: { name: string; label: string }[];
	onAction?: (name: string) => void;
	disabled?: boolean;
	onPress: () => void;
	onLongPress?: (() => void) | undefined;
}) {
	const colors = useColors();
	const tile = use(GridContext);
	const box = Math.min(PHOTO_BOX, Math.round(tile * 0.75));
	return (
		<Tappable
			accessibilityRole={state ? 'checkbox' : 'button'}
			accessibilityLabel={label}
			accessibilityHint={hint}
			accessibilityState={state ? { ...state, disabled } : { disabled }}
			accessibilityActions={actions ?? []}
			onAccessibilityAction={(event) => onAction?.(event.nativeEvent.actionName)}
			disabled={disabled}
			onPress={onPress}
			onLongPress={onLongPress}
			delayLongPress={LONG_PRESS_MS}
			scale={0.95}
			style={{ width: tile }}
		>
			<View
				style={{
					width: tile,
					height: Math.min(Math.round(tile * 0.8), MAX_HEIGHT),
					alignItems: 'center',
					justifyContent: 'center',
					borderRadius: RADIUS.card,
					borderCurve: 'continuous',
					backgroundColor: ticked ? colors.brand : 'transparent',
				}}
			>
				<View style={{ opacity: ticked ? 0.4 : 1 }}>
					<GroceryPhoto name={name} box={box} />
				</View>
				{face ? <View style={{ position: 'absolute', left: 4, bottom: 4 }}>{face}</View> : null}
				{corner}
			</View>
			<View style={{ alignItems: 'center', minHeight: 44, paddingTop: 6, paddingBottom: 4 }}>
				<Typography
					variant="meta"
					numberOfLines={2}
					style={[
						{ fontFamily: FONT.semibold, textAlign: 'center' },
						struck && { textDecorationLine: 'line-through' },
					]}
				>
					{name}
				</Typography>
				{detail ? (
					<Typography
						variant="meta"
						color="mutedForeground"
						numberOfLines={1}
						style={{ textAlign: 'center' }}
					>
						{detail}
					</Typography>
				) : null}
			</View>
		</Tappable>
	);
}
