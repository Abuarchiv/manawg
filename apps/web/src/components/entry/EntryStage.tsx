import localFont from 'next/font/local';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { LogoMark } from '@/components/ui/LogoMark';
import { Stage } from '@/components/wg/Stage';
import { cn } from '@/shared/lib/cn';
import { StageMotion } from './StageMotion';
import { StagePhoto, type StagePicture } from './StagePhoto';

/** The headings of the website, only on these pages. */
const display = localFont({
	src: '../../shared/fonts/newsreader-latin.woff2',
	weight: '400',
	display: 'swap',
	adjustFontFallback: 'Times New Roman',
	variable: '--font-display',
});

/**
 * Letters such as ą ł ś ğ ş İ, which the Latin file lacks. It comes first in the stack, so its
 * unicode-range decides: other text skips it, and it loads only when a heading needs it.
 */
const displayExt = localFont({
	src: '../../shared/fonts/newsreader-latin-ext.woff2',
	weight: '400',
	display: 'swap',
	preload: false,
	adjustFontFallback: false,
	variable: '--font-display-ext',
	declarations: [
		{
			prop: 'unicode-range',
			value:
				'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
		},
	],
});

/** Lets the stage take all the room the sheet below leaves; for the flex column that holds both. */
export const STAGE_COLUMN = 'flex flex-col [&>.stage]:flex [&>.stage]:flex-1 [&>.stage]:flex-col';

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
			? 'text-[length:min(2.75rem,11.4vw)] leading-[1] @max-[14rem]:text-[length:min(2.5rem,10vw)]'
			: 'text-[length:min(2.5rem,10.4vw)] leading-[1] @max-[14rem]:text-[length:min(2.25rem,11vw)]',
		longest > (wide ? 16 : 13) && 'hyphens-auto',
	);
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
				display.variable,
				displayExt.variable,
				'font-[family-name:var(--font-display-ext),var(--font-display)]',
				'min-w-0 text-balance outline-none [overflow-wrap:anywhere]',
				headlineSize(size, wide),
			)}
		>
			{children}
		</h1>
	);
}

/**
 * Green top of a page outside a flat: brand bar, headline and an engraving standing behind the sheet. No header lies over it, so nothing fades on scroll.
 */
export function EntryStage({
	home,
	back,
	action,
	photo,
	tall = false,
	lazyPhoto = false,
	children,
}: {
	/** Without a target the brand is plain text (the page above the router has no links). */
	home?: { href: string; label: string };
	back?: { label: string; onClick: () => void; disabled?: boolean } | undefined;
	action?: ReactNode;
	/** On a very low screen it yields to the main action. */
	photo?: StagePicture | undefined;
	/** The photo gets its own room below the headline instead of sitting beside it. */
	tall?: boolean;
	lazyPhoto?: boolean;
	children: ReactNode;
}) {
	const brand = (
		<>
			<LogoMark size={32} tile={false} glass aria-hidden />
			<span className="text-xl font-cut">ManaWG</span>
		</>
	);
	return (
		<Stage className="@container flex-1 animate-none! pt-[env(safe-area-inset-top,0px)]">
			<div className="flex min-h-13 flex-wrap items-center gap-x-3 py-2">
				{back && (
					<button
						type="button"
						tabIndex={0}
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
				<div
					className={cn(
						'relative flex-1 [@media(max-height:600px)]:min-h-0',
						tall ? 'min-h-44' : 'min-h-20 @max-[14rem]:hidden',
					)}
				>
					<StagePhoto key={photo} picture={photo} lazy={lazyPhoto} />
				</div>
			)}
			<StageMotion />
		</Stage>
	);
}
