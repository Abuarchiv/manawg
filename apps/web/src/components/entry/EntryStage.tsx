import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { LogoMark } from '@/components/ui/LogoMark';
import { Stage } from '@/components/wg/Stage';
import { cn } from '@/shared/lib/cn';
import { StageMotion } from './StageMotion';
import {
	PhotoRoom,
	pictureHeight,
	pictureRatio,
	StagePhoto,
	type StagePicture,
} from './StagePhoto';

/** Lets the stage take all the room the sheet below leaves; for the flex column that holds both. */
export const STAGE_COLUMN = 'flex flex-col [&>.stage]:flex [&>.stage]:flex-1 [&>.stage]:flex-col';

/** At night the main action carries the yellow of the stage, here on the sheet too. */
export const ENTRY_PAGE =
	'dark:[--primary-foreground:var(--on-yellow)] dark:[--primary:var(--yellow)]';

/**
 * Size of the one large sentence: the longest word decides, so it fits the column in one piece.
 * The vw part shrinks it on narrow phones; with very large text (narrow container) it may take more
 * of the screen, because the photo gives its room to the words.
 */
function headlineSize(text: string, wide: boolean): string {
	const longest = Math.max(...text.split(/\s+/).map((word) => word.length));
	if (longest <= 9) {
		return wide
			? 'text-[length:min(3.25rem,13.4vw)] leading-[1.02] @max-[14rem]:text-[length:min(3.25rem,14.4vw)]'
			: 'text-[length:min(2.5rem,10.3vw)] leading-[1.02] @max-[14rem]:text-[length:min(2.5rem,12.4vw)]';
	}
	if (longest <= (wide ? 14 : 11)) {
		return wide
			? 'text-[length:min(2.625rem,10.8vw)] leading-[1.04] @max-[14rem]:text-[length:min(2.625rem,9.6vw)]'
			: 'text-[length:min(2.125rem,8.8vw)] leading-[1.06] @max-[14rem]:text-[length:min(2.125rem,12vw)]';
	}
	return cn(
		wide
			? 'text-[length:min(2rem,8.3vw)] leading-[1.1] @max-[14rem]:text-[length:min(2rem,7.4vw)]'
			: 'text-[length:min(1.75rem,7.3vw)] leading-[1.1] @max-[14rem]:text-[length:min(1.75rem,9vw)]',
		longest > (wide ? 16 : 13) && 'hyphens-auto',
	);
}

/** As large as the free room allows, but never too small to be seen or wider than the page. */
function photoHeight(photo: StagePicture, tall: boolean): string {
	const small = pictureHeight(photo, 190);
	const large = pictureHeight(photo, tall ? 440 : 330);
	const width = Math.round(108 / pictureRatio(photo));
	return `clamp(min(${small}px, ${small / 3.9}vw), 100cqh + ${tall ? 0.5 : 2.25}rem, min(${large}px, ${width}cqw))`;
}

export function Headline({
	id,
	wide = false,
	size,
	children,
}: {
	/** With an id the headline can take the focus after a step change. */
	id?: string | undefined;
	wide?: boolean;
	/** Text that decides the size; needed when `children` is more than the plain sentence. */
	size: string;
	children: ReactNode;
}) {
	return (
		<h1
			id={id}
			tabIndex={id ? -1 : undefined}
			className={cn(
				'min-w-0 font-extrabold tracking-[-0.045em] text-balance outline-none [overflow-wrap:anywhere]',
				headlineSize(size, wide),
			)}
		>
			{children}
		</h1>
	);
}

/**
 * Yellow top of a page outside a flat: brand bar, headline and a photo standing behind the sheet,
 * as large as the free room allows. No header lies over it, so nothing fades on scroll.
 */
export function EntryStage({
	home,
	back,
	action,
	photo,
	tall = false,
	photoOverlay,
	children,
}: {
	/** Without a target the brand is plain text (the page above the router has no links). */
	home?: { href: string; label: string };
	back?: { label: string; onClick: () => void; disabled?: boolean } | undefined;
	action?: ReactNode;
	photo?: StagePicture | undefined;
	/** The photo gets its own room below the headline instead of sitting beside it. */
	tall?: boolean;
	/** Lies on the photo and grows with it; positions in per cent. */
	photoOverlay?: ReactNode;
	children: ReactNode;
}) {
	const brand = (
		<>
			<LogoMark size={26} tile={false} aria-hidden />
			<span className="text-xl font-bold tracking-[-0.03em]">ManaWG</span>
		</>
	);
	return (
		<Stage className="@container flex-1 animate-none! pt-[env(safe-area-inset-top,0px)]">
			<div className="flex min-h-15 flex-wrap items-center gap-x-3 py-2">
				{back && (
					<button
						type="button"
						onClick={back.onClick}
						disabled={back.disabled}
						aria-label={back.label}
						className="glass -ml-1 flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50"
					>
						<ChevronLeftIcon aria-hidden className="size-6" />
					</button>
				)}
				{home ? (
					<Link
						href={home.href}
						aria-label={home.label}
						className="flex min-h-11 items-center gap-2 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
					>
						{brand}
					</Link>
				) : (
					<span className="flex min-h-11 items-center gap-2">{brand}</span>
				)}
				{action && <div className="ml-auto">{action}</div>}
			</div>
			<div
				className={cn(
					'flex min-w-0 flex-col gap-2 pt-3',
					!photo && 'flex-1',
					!tall && 'w-[68%] @max-[14rem]:w-full',
				)}
			>
				{children}
			</div>
			{photo && (
				<div className={cn('relative flex-1', tall ? 'min-h-44' : 'min-h-20 @max-[14rem]:hidden')}>
					<PhotoRoom>
						<StagePhoto
							key={photo}
							picture={photo}
							className={cn(
								'bottom-[-3rem]',
								tall ? 'left-1/2 -translate-x-1/2' : 'right-[-0.75rem]',
							)}
							style={{ height: photoHeight(photo, tall) }}
						>
							{photoOverlay}
						</StagePhoto>
					</PhotoRoom>
				</div>
			)}
			<StageMotion />
		</Stage>
	);
}
