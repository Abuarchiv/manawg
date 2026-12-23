import type { CSSProperties } from 'react';

/** Only words of this length may be hyphenated; short ones move to the next line whole. */
const HYPHENATE_FROM = 13;

/** As large as `most` rem, but never so large that the longest word has to break in its container. */
export function titleSize(title: string, most: number, share: number): CSSProperties {
	const longest = Math.max(...title.split(/[\s-]+/).map((word) => word.length));
	return {
		fontSize: `max(1.0625rem, min(${most}rem, ${Math.round(share / longest)}cqw))`,
		...(longest >= HYPHENATE_FROM ? { hyphens: 'auto' } : {}),
	};
}
