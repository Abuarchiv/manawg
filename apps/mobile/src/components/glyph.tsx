import Svg, { Path } from 'react-native-svg';

type Drawing = { fill?: string; line?: string; width?: number };

/**
 * Shapes of `apps/web/src/components/ui/icons.tsx` on 24 x 24, only those the app draws: things are
 * solid shapes with their details cut out, signs are one heavy round line.
 */
const line = (d: string): Drawing => ({ line: d });
/** A solid shape (inner outlines are holes), with lines of its own if it needs any. */
const solid = (fill: string, lines?: string, width = 2.4): Drawing => ({
	fill,
	...(lines ? { line: lines, width } : {}),
});
const dot = (x: number, y: number, r: number) =>
	`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const post = (x: number, y: number, length: number, r = 1.1) =>
	`M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0v${length}a${r} ${r} 0 0 1 ${-2 * r} 0Z`;
const HEAD = dot(9.5, 7.3, 5);
const SHOULDERS = 'M9.5 13.8c4.7 0 8 2.4 8 5.5 0 3.6-16 3.6-16 0 0-3.1 3.3-5.5 8-5.5Z';

const GLYPHS = {
	check: line('M4.5 12.8 9.6 18 19.5 6.5'),
	plus: line('M12 4.5v15M4.5 12h15'),
	minus: line('M4.5 12h15'),
	close: line('M6 6l12 12M18 6 6 18'),
	chevronLeft: line('M15 5l-7 7 7 7'),
	chevronRight: line('M9 5l7 7-7 7'),
	chevronDown: line('M5 9l7 7 7-7'),
	invite: solid(`${HEAD}${SHOULDERS}`, 'M19 5.5v6.5M15.8 8.7h6.5'),
	pencil: solid(
		'M14.3 4.7a3.3 3.3 0 0 1 4.7 4.7l-1.2 1.2-4.7-4.7ZM11.7 7.3l4.7 4.7-8.3 8.3q-.6.6-1.5.8l-3.3.7c-.7.1-1.2-.4-1.1-1.1l.7-3.3q.2-.9.8-1.5Z',
	),
	basket: solid(
		`M3.5 9.5h17c1.2 0 1.9.9 1.6 2l-1.9 7.3Q19.4 22 16.2 22H7.8q-3.2 0-4-3.2L1.9 11.5c-.3-1.1.4-2 1.6-2Z${post(8.5, 13.5, 4)}${post(12, 13.5, 4)}${post(15.5, 13.5, 4)}`,
		'M6.7 9.5 10 3M17.3 9.5 14 3',
	),
} satisfies Record<string, Drawing>;

export type GlyphName = keyof typeof GLYPHS;

/** A decorative icon; the control or text next to it carries the name for screen readers. */
export function Glyph({
	name,
	size = 20,
	color,
	strokeWidth,
}: {
	name: GlyphName;
	size?: number;
	color: string;
	/** Overrides the weight of the line of a sign. */
	strokeWidth?: number;
}) {
	const { fill, line, width } = GLYPHS[name] as Drawing;
	return (
		<Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
			{fill ? <Path d={fill} fill={color} fillRule="evenodd" /> : null}
			{line ? (
				<Path
					d={line}
					fill="none"
					stroke={color}
					strokeWidth={strokeWidth ?? width ?? 2.4}
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			) : null}
		</Svg>
	);
}
