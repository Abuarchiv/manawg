import type { CSSProperties, ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { fitThing, type Thing, thingRatio } from '@/shared/things';
import styles from './entry.module.css';

/** Width and height of the photos only the pages outside a flat need; the files are in public/entry. */
const OWN = {
	envelope: [1200, 763],
	phone: [1100, 703],
	// With room below it, where the unplugged cable lies.
	router: [1200, 1080],
	sock: [538, 717],
} as const;

/** `entry/…` is a photo of its own, any other name one of the everyday things. */
export type StagePicture = Thing | `entry/${keyof typeof OWN}`;

const ownSize = (picture: StagePicture) =>
	picture.startsWith('entry/') ? OWN[picture.slice(6) as keyof typeof OWN] : null;

export function pictureRatio(picture: StagePicture): number {
	const own = ownSize(picture);
	return own ? own[0] / own[1] : thingRatio(picture as Thing);
}

/** Height at which pictures of the same `box` look equally big. */
export function pictureHeight(picture: StagePicture, box: number): number {
	const own = ownSize(picture);
	return own
		? Math.round((box * own[1]) / Math.max(...own))
		: fitThing(picture as Thing, box).height;
}

/**
 * Lets the photos inside measure themselves against the free room (`cqh`). Out of the flow, because
 * Chromium resolves `cqh` to 0 when the size container itself grows as an item of nested flex columns.
 */
export function PhotoRoom({ children }: { children: ReactNode }) {
	return <div className="absolute inset-0 [container-type:size]">{children}</div>;
}

/**
 * A photo on the stage. The next page showing the same one takes it over from here (StageMotion),
 * and it gives way a little under the finger.
 */
export function StagePhoto({
	picture,
	className,
	style,
	delay = 0,
	children,
}: {
	picture: StagePicture;
	className?: string;
	/** Sets the height; the width follows from the photo. */
	style: CSSProperties;
	/** Milliseconds until it arrives, for several photos one after the other. */
	delay?: number;
	/** Lies on the photo and grows with it; positions in per cent. */
	children?: ReactNode;
}) {
	const image = {
		// The mirror ball comes down from the ceiling.
		className: cn('stage-photo', picture === 'disco' && styles.drop),
		style: { width: '100%', height: '100%', animationDelay: `${delay}ms` },
	};
	return (
		<div
			aria-hidden
			data-flies={picture}
			className={cn('absolute', className)}
			style={{ aspectRatio: pictureRatio(picture), ...style }}
		>
			{/* A box of its own: the negative margins of the photo would move `children` with it. */}
			<div className="relative flow-root size-full origin-bottom">
				<div className="size-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.3,2,0.5,1)] motion-safe:active:scale-105 motion-safe:active:-rotate-3">
					{ownSize(picture) ? (
						// biome-ignore lint/performance/noImgElement: a cut-out in its final size, like ThingPhoto.
						<img
							src={`/${picture}.webp`}
							alt=""
							draggable={false}
							className={cn('pointer-events-none max-w-none object-contain', image.className)}
							style={image.style}
						/>
					) : (
						<ThingPhoto thing={picture as Thing} box={0} {...image} />
					)}
					{children}
				</div>
			</div>
		</div>
	);
}
