import { ShoppingBasket } from 'lucide-react';
import type { CSSProperties } from 'react';
import { cn } from '@/shared/lib/cn';
import { fitThing, type Thing, thingTone, thingUrl } from '@/shared/things';

/**
 * Cut-out photo of an everyday object. `box` is the optical size: tall and wide things look equally big.
 * With 0 the photo fills the place around it, which is always a large one.
 */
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
		// biome-ignore lint/performance/noImgElement: cut-outs in two prepared sizes; the image optimizer would only add a request.
		<img
			src={thingUrl(thing, box || Number.POSITIVE_INFINITY)}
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

/** Leading picture of a list row: the thing on a quiet ground, a basket without a matching photo. */
export function ThingTile({
	thing,
	size = 52,
	tinted = false,
	className,
}: {
	thing: Thing | undefined;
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
				<ShoppingBasket
					className="text-muted-foreground"
					style={{ width: size * 0.45, height: size * 0.45 }}
					strokeWidth={1.6}
				/>
			)}
		</span>
	);
}
