import { Fragment } from 'react';
import { splitTimes } from './split-times';

/** Text with its times gone over with a yellow marker. */
export function MarkedTimes({ children }: { children: string }) {
	return splitTimes(children).map((part, index) =>
		index % 2 ? (
			// biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed text never move
			<mark key={index} className="story-mark">
				{part}
			</mark>
		) : (
			// biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed text never move
			<Fragment key={index}>{part}</Fragment>
		),
	);
}
