import { type CSSProperties, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { CalendarLeaf } from '@/components/wg/CalendarLeaf';
import { cn } from '@/shared/lib/cn';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { eventThing, fitThing } from '@/shared/things';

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
		fontSize: `max(1.15rem, min(${maxRem * (title.length > 34 ? 0.66 : title.length > 20 ? 0.82 : 1)}rem, ${Math.round((share * 205) / longest)}cqw))`,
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

/**
 * Top of an event sheet, yellow like every event: words on the left, the thing cropped at the right edge. It changes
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
			className="studio @container relative isolate mx-5 flex min-h-44 shrink-0 flex-col overflow-hidden rounded-[2rem] p-5 outline-none"
			style={{ '--ground': 'var(--yellow)' } as CSSProperties}
		>
			{title.trim() && (
				<span
					ref={pictureRef}
					aria-hidden
					className="absolute right-0 bottom-0 -z-10 translate-x-[16%] translate-y-[8%] @max-[14rem]:hidden"
				>
					<EventObject
						title={title}
						date={date}
						box={190}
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

/** Lower part of an event sheet. */
export const SHEET_BODY = '@container relative flex min-w-0 grow flex-col px-5 pt-4 pb-4';
/** Scroll area of the sheet. */
export const SHEET_SCROLL =
	'flex min-h-0 grow scroll-pb-4 flex-col overflow-y-auto overscroll-contain';
/** Buttons of the sheet; the content fades out above them. */
export const SHEET_FOOTER =
	'relative bg-popover pt-1 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-popover before:to-transparent';
