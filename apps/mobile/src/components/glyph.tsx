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
const DISC = dot(12, 12, 10);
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
	read: line('M1.8 13 6 17.4 14.4 7M11.4 16.6l.8.8L22 7'),
	reply: line('M9 5 3.5 10.5 9 16M3.5 10.5H14q6.5 0 6.5 7.5'),
	at: {
		line: 'M15.7 12a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 0 1 7.4 0ZM15.7 8.3v4.7a2.7 2.7 0 0 0 5.3 0v-1a9 9 0 1 0-3.5 7.1',
		width: 2.1,
	},
	send: solid('M20.8 4.6 4.2 10.2q-1.6.6 0 1.4l5.6 2.6 2.6 5.6q.8 1.6 1.4 0Z'),
	clock: solid(
		`${DISC}M12 5.7a1.2 1.2 0 0 0-1.2 1.2V12c0 .4.2.8.5 1l3.2 2.5a1.2 1.2 0 0 0 1.5-1.9l-2.8-2.2V6.9A1.2 1.2 0 0 0 12 5.7Z`,
	),
	calendar: solid(
		'M7 2a1.2 1.2 0 0 1 1.2 1.2V4h7.6v-.8a1.2 1.2 0 0 1 2.4 0v.9C20.5 4.4 22 6 22 8.5V17q0 5-5 5H7q-5 0-5-5V8.5C2 6 3.5 4.4 5.8 4.1v-.9A1.2 1.2 0 0 1 7 2ZM4.4 10v7q0 2.6 2.6 2.6h10q2.6 0 2.6-2.6v-7ZM7 12.5h4v4H7Z',
	),
	away: solid(
		`M7 7.5h10q5 0 5 5V16q0 5-5 5H7q-5 0-5-5v-3.5q0-5 5-5Z${post(7.5, 11.5, 5.5)}${post(16.5, 11.5, 5.5)}`,
		'M8.5 7V5.8q0-2.3 2.3-2.3h2.4q2.3 0 2.3 2.3V7',
	),
	alert: solid(`${DISC}${post(12, 7.2, 5.3, 1.3)}${dot(12, 16.8, 1.45)}`),
	more: solid(`${dot(4.5, 12, 2.1)}${dot(12, 12, 2.1)}${dot(19.5, 12, 2.1)}`),
	pin: solid(
		'M8.5 2h7c1.6 0 2.1 1.6 1 2.5l-.9.8.6 5.2 2.5 2.6c1.2 1.2.6 2.9-1 2.9H6.3c-1.6 0-2.2-1.7-1-2.9l2.5-2.6.6-5.2-.9-.8C6.4 3.6 6.9 2 8.5 2Z',
		'M12 16v6',
	),
	copy: solid(
		'M11.5 7.5h6.5q4 0 4 4V18q0 4-4 4h-6.5q-4 0-4-4v-6.5q0-4 4-4Z',
		'M4 15.2Q3.2 14.5 3.2 13V6.2q0-3 3-3H13q1.5 0 2.2.8',
	),
	trash: solid(
		'M4.6 8.2h14.8l-.9 10.1Q18.2 22 14.5 22h-5q-3.7 0-4-3.7ZM8.9 11.8l.4 6a1 1 0 0 0 2-.1l-.4-6a1 1 0 0 0-2 .1ZM13.1 11.7l-.4 6a1 1 0 0 0 2 .1l.4-6a1 1 0 0 0-2-.1Z',
		'M3.5 5.5h17M9 5l.6-1.6q.3-.9 1.2-.9h2.4q.9 0 1.2.9L15 5',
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
