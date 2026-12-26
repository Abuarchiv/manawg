import { useLocale } from 'next-intl';
import type { CSSProperties } from 'react';
import { Button } from '@/components/ui/button';
import { ClockIcon } from '@/components/ui/icons';
import type { Locale } from '@/shared/i18n/locale';
import { choreThing } from '@/shared/things';
import type { DoneChore } from '../_hooks/use-home-chore-completion';
import { StartCard } from './StartCard';

/** Strips of paper: where each lands (px from the middle), its turn and its colour. */
const PAPER: ReadonlyArray<readonly [x: number, y: number, turn: number, colour: string]> = [
	[-150, -26, 40, '#ee4a0c'],
	[-118, 40, -30, '#ffd32b'],
	[-104, -64, 70, '#fff'],
	[-72, -78, 12, '#67b4ff'],
	[-166, 18, 80, '#fff'],
	[-34, -84, -50, '#ee4a0c'],
	[36, -80, 24, '#fff'],
	[78, -70, -64, '#ffd32b'],
	[112, -44, 50, '#67b4ff'],
	[152, -18, -20, '#ee4a0c'],
	[128, 44, 60, '#fff'],
	[168, 26, 0, '#ffd32b'],
];

/**
 * The outcome and the way back take the place of the chore on the same card, so nothing the reader is
 * looking at moves. A chore that still waits for the connection is not celebrated yet: it stands there
 * with a clock until it is sent.
 */
export function DoneMoment({ done }: { done: DoneChore }) {
	const locale = useLocale() as Locale;
	return (
		<StartCard
			thing={choreThing(done.title, locale)}
			done
			{...(done.waiting ? { badge: ClockIcon } : {})}
			overlay={
				!done.waiting &&
				PAPER.map(([x, y, turn, colour]) => (
					<span
						key={`${x}:${y}`}
						className="stage-paper absolute top-1/2 left-1/2 h-4 w-1.5 rounded-xs"
						style={
							{
								'--x': `${x}px`,
								'--y': `${y}px`,
								'--turn': `${turn}deg`,
								background: colour,
							} as CSSProperties
						}
					/>
				))
			}
		>
			<p
				role="status"
				className="text-2xl leading-[1.15] font-cut text-pretty break-words hyphens-auto"
			>
				{done.message}
			</p>
			{done.undo && <Button onClick={done.undo.onAction}>{done.undo.label}</Button>}
		</StartCard>
	);
}
