import type { CSSProperties } from 'react';
import { cn } from '@/shared/lib/cn';
import { fitThing, type Thing, thingTone, thingUrl } from '@/shared/things';

/** Cut-out photo of an everyday object. `box` is the optical size: tall and wide things look equally big. */
export function ThingPhoto({
	thing,
	box,
	className,
	style,
}: {
	thing: Thing;
	box: number;
	className?: string;
	style?: CSSProperties;
}) {
	return (
		// biome-ignore lint/performance/noImgElement: small WebP cut-outs in their final size; the image optimizer would only add a request.
		<img
			src={thingUrl(thing)}
			alt=""
			draggable={false}
			decoding="async"
			className={cn(
				'pointer-events-none max-w-none shrink-0 object-contain select-none',
				className,
			)}
			style={{ ...fitThing(thing, box), ...style }}
		/>
	);
}

/**
 * Leading picture of a list row: the thing on a quiet ground. Without a matching photo the first
 * letter of `name` stands in.
 */
export function ThingTile({
	thing,
	name,
	size = 52,
	tinted = false,
	className,
}: {
	thing: Thing | undefined;
	name: string;
	size?: number;
	/** Ground in the tone of the thing instead of grey. */
	tinted?: boolean;
	className?: string;
}) {
	return (
		<span
			aria-hidden
			className={cn(
				'flex shrink-0 items-center justify-center overflow-hidden bg-secondary',
				className,
			)}
			style={{
				width: size,
				height: size,
				borderRadius: Math.round(size * 0.29),
				...(tinted && thing ? { background: thingTone(thing) } : {}),
			}}
		>
			{thing ? (
				<ThingPhoto thing={thing} box={size * 0.84} />
			) : (
				<span className="font-bold text-muted-foreground" style={{ fontSize: size * 0.4 }}>
					{name.trim().charAt(0).toLocaleUpperCase()}
				</span>
			)}
		</span>
	);
}
