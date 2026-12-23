import { type CSSProperties, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { SheetBar } from '@/components/wg/SheetBar';
import { CalendarLeaf } from '@/features/events/components/CalendarLeaf';
import { EVENT_GROUND } from '@/features/events/components/EntryPicture';
import { cn } from '@/shared/lib/cn';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { eventThing, fitThing } from '@/shared/things';

/** Colours of what stands on the blue: its own ink, and light instead of grey under buttons. */
const ON_GROUND =
	'[--accent:rgb(255_255_255/0.75)] [--foreground:#0a2540] [--ring:var(--foreground)] [--secondary-foreground:var(--foreground)] [--secondary:rgb(255_255_255/0.5)] dark:[--accent:rgb(255_255_255/0.24)] dark:[--foreground:#eaf3ff] dark:[--secondary:rgb(255_255_255/0.14)]';

/**
 * As large as the longest word allows, so that only a very long one is broken; `share` is the part
 * of the container the title may fill.
 */
export function titleSize(title: string, share: number, maxRem: number): CSSProperties {
	// "WG-Essen" stays in one piece, a longer compound may break at its hyphen.
	const words = title.split(/\s+/).flatMap((word) => (word.length > 12 ? word.split('-') : word));
	const letters = Math.max(...words.map((word) => word.length), 5);
	const longest = Math.min(letters, 14);
	return {
		hyphens: letters > longest ? 'auto' : 'manual',
		fontSize: `max(1.15rem, min(${maxRem * (title.length > 34 ? 0.66 : title.length > 20 ? 0.82 : 1)}rem, ${Math.round((share * 158) / longest)}cqw))`,
	};
}

/** The thing itself, large: its photo, else a calendar leaf with the day. */
export function EventObject({
	title,
	date,
	box,
	base,
	className,
}: {
	title: string;
	date: Date;
	/** Optical size in a container of `base` pixels; a narrower one shrinks it. */
	box: number;
	base: number;
	className?: string;
}) {
	const thing = eventThing(title);
	const fit = (width: number) => `min(${width}px, ${Math.round((width / base) * 100)}cqw)`;
	return thing ? (
		<ThingPhoto
			key={thing}
			thing={thing}
			box={box}
			className={cn('thing-shadow', className)}
			style={
				{
					width: fit(fitThing(thing, box).width),
					height: 'auto',
					'--turn': '-6deg',
				} as CSSProperties
			}
		/>
	) : (
		<CalendarLeaf
			date={date}
			width={fit(Math.round(box * 0.72))}
			className={cn('rotate-6', className)}
		/>
	);
}

/** Light on the ground, brightest behind the thing. */
export function GroundLight() {
	return (
		<span
			aria-hidden
			className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_85%_55%,rgb(255_255_255/0.5),transparent_62%)] dark:opacity-25"
		/>
	);
}

/**
 * Bar of an event sheet; stands on the ground above the stage. At a large text size its title would
 * break letter by letter, and the stage below says it anyway.
 */
export function EventSheetBar({ title, action }: { title: string; action?: ReactNode }) {
	return (
		<div className={cn('shrink-0', ON_GROUND)}>
			<SheetBar title={title} action={action} />
		</div>
	);
}

/**
 * Coloured top of an event sheet: words on the left, the thing cropped at the right edge. It changes
 * while the title is typed; opened from a row or poster, that photo flies into its place.
 */
export function EventStage({
	title,
	date,
	from,
	children,
	ref,
}: {
	/** Empty for a new event without a title: there is nothing to show yet. */
	title: string;
	date: Date;
	from?: HTMLElement | null | undefined;
	children: ReactNode;
	ref?: Ref<HTMLDivElement> | undefined;
}) {
	const pictureRef = useRef<HTMLSpanElement>(null);
	const thing = eventThing(title);
	const [openedWith] = useState(thing);
	useEffect(() => {
		const hero = pictureRef.current?.querySelector('img');
		return flyPhoto(from, hero);
	}, [from]);
	return (
		<div
			ref={ref}
			tabIndex={-1}
			className={cn(
				'@container relative isolate flex min-h-[min(13.5rem,216px)] shrink-0 flex-col overflow-hidden px-5 pt-1 pb-12 outline-none',
				EVENT_GROUND,
				ON_GROUND,
			)}
		>
			<GroundLight />
			{title.trim() && (
				<span
					ref={pictureRef}
					aria-hidden
					className="absolute top-1 right-0 -z-10 translate-x-[16%] @max-[14rem]:hidden"
				>
					<EventObject
						title={title}
						date={date}
						box={210}
						base={374}
						// The photo that flies in is already moving.
						className={cn(
							'rotate-(--turn)',
							!(from && thing === openedWith) && 'motion-safe:animate-story-thing',
						)}
					/>
				</span>
			)}
			{children}
		</div>
	);
}

/** The sheet itself: the ground reaches up to its handle. */
export const EVENT_SHEET = cn(EVENT_GROUND, 'overflow-hidden');
/** White part of an event sheet; its round corners lie over the lower edge of the stage. */
export const SHEET_BODY =
	'@container relative -mt-7 flex min-w-0 grow flex-col rounded-t-4xl bg-popover px-5 pt-5 pb-4 text-popover-foreground';
/** Scroll area of the sheet: pulled past its ends it shows the ground above and white below. */
export const SHEET_SCROLL =
	'flex min-h-0 grow scroll-pb-4 flex-col overflow-y-auto overscroll-contain bg-[linear-gradient(#7cc2ff_50%,var(--popover)_50%)] dark:bg-[linear-gradient(#244a75_50%,var(--popover)_50%)]';
/** Buttons of the sheet; the content fades out above them. */
export const SHEET_FOOTER =
	'relative bg-popover pt-1 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-popover before:to-transparent';
