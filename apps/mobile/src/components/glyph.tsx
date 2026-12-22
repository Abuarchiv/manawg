import Svg, { Path } from 'react-native-svg';
import { GLYPHS } from '~/components/glyph-paths';

export type GlyphName = keyof typeof GLYPHS;

/** A decorative icon; the control or text next to it carries the name for screen readers. */
export function Glyph({
	name,
	size = 20,
	color,
}: {
	name: GlyphName;
	size?: number;
	color: string;
}) {
	return (
		<Svg width={size} height={size} viewBox="0 0 256 256" accessibilityElementsHidden>
			<Path d={GLYPHS[name]} fill={color} />
		</Svg>
	);
}
