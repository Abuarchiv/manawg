import { Image, type StyleProp, View, type ViewStyle } from 'react-native';
import { fitThing, type Thing as ThingName } from '@/shared/things';
import { Glyph, type GlyphName } from '~/components/glyph';
import { useColors, useScheme } from '~/lib/theme';

// Every small photo of `apps/web/public/things/`, found by name. The large avif versions stay out.
const photos = require.context('../../../web/public/things', false, /\.webp$/);

/**
 * Cut-out photo of an everyday object. `box` is the optical size: tall and wide things look
 * equally big. The photo stands for what it shows, so screen readers skip it.
 */
export function Thing({
	thing,
	box,
	shadow = false,
}: {
	thing: ThingName;
	box: number;
	/** For large photos at the top of a page (`thing-shadow` on the web). */
	shadow?: boolean;
}) {
	const dark = useScheme() === 'dark';
	return (
		<Image
			source={photos(`./${thing}.webp`)}
			resizeMode="contain"
			// Android scales a large picture down without smoothing otherwise.
			resizeMethod="resize"
			accessible={false}
			// Dark bin bags would vanish on the dark page, so they are lifted as in the web app.
			style={[
				fitThing(thing, box),
				thing === 'trashbag' && dark && DARK_TRASHBAG,
				shadow && SHADOW,
			]}
		/>
	);
}

/** No `brightness`: iOS lays that one over the whole box and turns the cut-out into a white square. */
const DARK_TRASHBAG = { filter: [{ contrast: 0.65 }] } as const;
const SHADOW = {
	filter: [
		{ dropShadow: { offsetX: 0, offsetY: 8, standardDeviation: 5, color: 'rgba(23,24,26,0.16)' } },
	],
} as const;

/** Leading picture of a list row: the thing itself, a basket for groceries without a photo. */
export function ThingTile({
	thing,
	size,
	glyph = 'basket',
	style,
}: {
	thing: ThingName | undefined;
	size: number;
	/** What stands there without a photo. */
	glyph?: GlyphName;
	style?: StyleProp<ViewStyle>;
}) {
	const colors = useColors();
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}
		>
			{thing ? (
				<Thing thing={thing} box={size} />
			) : (
				<Glyph name={glyph} size={Math.round(size * 0.45)} color={colors.mutedForeground} />
			)}
		</View>
	);
}
