import { Check } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { type CSSProperties, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { Stage } from '@/components/wg/Stage';
import { cn } from '@/shared/lib/cn';
import { choreThing } from '@/shared/things';
import type { DoneChore } from '../_hooks/use-home-chore-completion';

/** How long the large picture stays before the stage closes to one line with the way back. */
const LARGE_MS = 1500;

/** Strips of paper: where each lands (px from the middle), its turn and its colour. */
const PAPER: ReadonlyArray<readonly [x: number, y: number, turn: number, colour: string]> = [
	[-150, -26, 40, '#ee4a0c'],
	[-118, 40, -30, '#17181a'],
	[-104, -64, 70, '#fff'],
	[-72, -78, 12, '#17784a'],
	[-166, 18, 80, '#fff'],
	[-34, -84, -50, '#ee4a0c'],
	[36, -80, 24, '#fff'],
	[78, -70, -64, '#17181a'],
	[112, -44, 50, '#17784a'],
	[152, -18, -20, '#ee4a0c'],
	[128, 44, 60, '#fff'],
	[168, 26, 0, '#17181a'],
];

function CheckBadge({ className, size }: { className: string; size: string }) {
	return (
		<span
			className={cn(
				'motion-safe:animate-story-check absolute flex items-center justify-center rounded-full bg-[#17181a] text-white shadow-float dark:bg-yellow dark:text-on-yellow',
				className,
			)}
		>
			<Check className={size} strokeWidth={3} aria-hidden />
		</span>
	);
}

/** Takes the stage for a moment after a chore was done, then keeps the outcome and the way back. */
export function DoneMoment({ done }: { done: DoneChore }) {
	const t = useTranslations('home.stage');
	const reducedMotion = useReducedMotion();
	const [closed, setClosed] = useState(false);
	const large = !closed && !reducedMotion;
	const thing = choreThing(done.title) ?? 'spray';
	useEffect(() => {
		const timer = setTimeout(() => setClosed(true), LARGE_MS);
		return () => clearTimeout(timer);
	}, []);
	return (
		<Stage
			className={cn(
				'justify-end transition-[min-height] duration-500 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-reduce:transition-none starting:min-h-24',
				large ? 'min-h-72' : 'min-h-24',
			)}
		>
			<div
				aria-hidden
				className={cn(
					'pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-4 transition-[opacity,transform] duration-300',
					!large && '-translate-y-6 scale-75 opacity-0',
				)}
			>
				<span className="relative flex h-46 items-center justify-center">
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
					<ThingPhoto
						thing={thing}
						box={190}
						className="motion-safe:animate-story-thing drop-shadow-[0_0.75rem_0.75rem_rgb(60_40_0/0.28)]"
					/>
					<CheckBadge className="-right-3 bottom-1 size-14" size="size-8" />
				</span>
				<span className="text-5xl font-extrabold tracking-[-0.04em]">{t('done')}</span>
			</div>
			<div
				className={cn(
					'flex min-h-24 items-center gap-3 transition-opacity duration-300',
					large && 'opacity-0',
				)}
			>
				<span aria-hidden className="relative -ml-1 shrink-0">
					<ThingPhoto thing={thing} box={72} />
					<CheckBadge className="-right-2 -bottom-1 size-8" size="size-5" />
				</span>
				<p
					role="status"
					className="min-w-0 flex-1 text-body leading-snug font-semibold text-pretty"
				>
					{done.message}
				</p>
				{done.undo && (
					<Button
						variant="secondary"
						className="shrink-0 bg-white/60 dark:bg-white/15"
						onClick={done.undo.onAction}
					>
						{done.undo.label}
					</Button>
				)}
			</div>
		</Stage>
	);
}
