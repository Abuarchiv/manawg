import { useTranslations } from 'next-intl';
import { type CSSProperties, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon, ClockIcon, type Icon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { Stage } from '@/components/wg/Stage';
import { cn } from '@/shared/lib/cn';
import { choreThing, type Thing } from '@/shared/things';
import type { DoneChore } from '../_hooks/use-home-chore-completion';

/** How long the large picture hangs over the page. The line with the way back is there all along. */
const LARGE_MS = 1200;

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

/** The check in the corner of a photo on the stage. */
export function StageBadge({
	icon: Icon = CheckIcon,
	className,
	size,
}: {
	icon?: Icon;
	className: string;
	size: string;
}) {
	return (
		<span
			className={cn(
				'motion-safe:animate-story-check absolute flex items-center justify-center rounded-full bg-[#17181a] text-white shadow-float dark:bg-yellow dark:text-on-yellow',
				className,
			)}
		>
			<Icon className={size} strokeWidth={3} aria-hidden />
		</span>
	);
}

/** The large picture on its cloth, with paper flying off it. */
function Unrolled({ thing, large }: { thing: Thing; large: boolean }) {
	const t = useTranslations('home.stage');
	return (
		<div aria-hidden className="pointer-events-none relative z-10 h-0 motion-reduce:hidden">
			<div
				className={cn(
					'stage-unroll absolute inset-x-0 -top-8 flex h-62 flex-col items-center justify-center rounded-b-4xl transition-[opacity,translate] duration-200',
					!large && '-translate-y-4 opacity-0',
				)}
			>
				<span className="relative flex h-40 items-center justify-center">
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
					<ThingPhoto thing={thing} box={164} className="animate-story-thing thing-shadow" />
					<StageBadge className="-right-3 bottom-1 size-13" size="size-7" />
				</span>
				<span className="text-5xl font-extrabold tracking-[-0.04em]">{t('done')}</span>
			</div>
		</div>
	);
}

/**
 * The outcome and the way back take the place of the chore. The large picture unrolls below it over
 * the page, so nothing the reader is looking at moves. A chore that still waits for the connection is
 * not celebrated yet: it stands there with a clock until it is sent.
 */
export function DoneMoment({ done }: { done: DoneChore }) {
	const [large, setLarge] = useState(!done.waiting);
	const thing = choreThing(done.title);
	useEffect(() => {
		const timer = setTimeout(() => setLarge(false), LARGE_MS);
		return () => clearTimeout(timer);
	}, []);
	return (
		<>
			<Stage className="@container min-h-18 justify-center">
				{/* On a narrow phone the way back stands below the sentence instead of squeezing it. */}
				<div className="flex items-center gap-3 @max-[19rem]:flex-wrap">
					<span
						aria-hidden
						className={cn(
							'relative -ml-1 shrink-0 transition-opacity duration-300',
							large && 'motion-safe:opacity-0',
						)}
					>
						<ThingPhoto thing={thing} box={72} />
						<StageBadge
							icon={done.waiting ? ClockIcon : CheckIcon}
							className="-right-2 -bottom-1 size-8"
							size="size-5"
						/>
					</span>
					<p
						role="status"
						className="min-w-0 flex-1 text-body leading-snug font-semibold text-pretty break-words hyphens-auto"
					>
						{done.message}
					</p>
					{done.undo && (
						<Button
							variant="secondary"
							className="h-11 shrink-0 bg-white/60 @max-[19rem]:w-full dark:bg-white/15"
							onClick={done.undo.onAction}
						>
							{done.undo.label}
						</Button>
					)}
				</div>
			</Stage>
			{!done.waiting && <Unrolled thing={thing} large={large} />}
		</>
	);
}
