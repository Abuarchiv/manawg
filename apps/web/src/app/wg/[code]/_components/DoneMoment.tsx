import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { Button } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { Stage } from '@/components/wg/Stage';
import { choreThing } from '@/shared/things';
import type { DoneChore } from '../_hooks/use-home-chore-completion';

/** Strips of paper: where each lands (px from the middle), its turn and its colour. */
const PAPER: ReadonlyArray<readonly [x: number, y: number, turn: number, colour: string]> = [
	[-150, -46, 40, '#ee4a0c'],
	[-118, 30, -30, '#17181a'],
	[-104, -84, 70, '#fff'],
	[-72, -104, 12, '#17784a'],
	[-166, 8, 80, '#fff'],
	[-34, -118, -50, '#ee4a0c'],
	[36, -112, 24, '#fff'],
	[78, -96, -64, '#17181a'],
	[112, -62, 50, '#17784a'],
	[152, -28, -20, '#ee4a0c'],
	[128, 34, 60, '#fff'],
	[168, 16, 0, '#17181a'],
];

/** Takes the stage for a few seconds after a chore was done, with the way back. */
export function DoneMoment({ done }: { done: DoneChore }) {
	const t = useTranslations('home.stage');
	return (
		<Stage className="min-h-80 items-center gap-1 pt-2 text-center">
			<div aria-hidden className="relative flex h-44 items-center justify-center">
				<ThingPhoto
					thing={choreThing(done.title)}
					box={184}
					className="motion-safe:animate-story-thing drop-shadow-[0_0.75rem_0.75rem_rgb(60_40_0/0.28)]"
				/>
				<span className="motion-safe:animate-story-check absolute right-0 bottom-2 flex size-14 items-center justify-center rounded-full bg-[#17181a] text-white shadow-float dark:bg-yellow dark:text-on-yellow">
					<Check className="size-8" strokeWidth={3} />
				</span>
				{PAPER.map(([x, y, turn, colour]) => (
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
				))}
			</div>
			<p className="text-4xl font-extrabold">{t('done')}</p>
			<p role="status" className="min-h-10 max-w-72 text-sm font-medium text-pretty">
				{done.message}
			</p>
			{done.undo && (
				<Button
					variant="secondary"
					className="bg-white/60 dark:bg-white/15"
					onClick={done.undo.onAction}
				>
					{done.undo.label}
				</Button>
			)}
		</Stage>
	);
}
