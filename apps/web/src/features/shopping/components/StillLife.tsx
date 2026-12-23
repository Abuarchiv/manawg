import { cn } from '@/shared/lib/cn';
import { type Thing, thingRatio, thingUrl } from '@/shared/things';
import styles from './shopping.module.css';

/** About as big as the biggest thing gets here, which decides the file it is drawn from. */
export const TABLE_BOX = 200;

/** Seat of a thing, in percent of the picture's width; `bottom` in percent of its height. */
interface Seat {
	middle: number;
	/** Tallest and widest a thing gets here. */
	height: number;
	width: number;
	bottom: number;
	tilt?: number;
	layer: number;
}

/** Tall things stand in the back, wide ones lie in front of them. Order: see `setTable`. */
const TABLE: readonly Seat[] = [
	{ middle: 33, height: 60, width: 30, bottom: 9, layer: 0 },
	{ middle: 57, height: 50, width: 28, bottom: 6, layer: 1 },
	{ middle: 82, height: 60, width: 27, bottom: 11, layer: 0 },
	{ middle: 25, height: 36, width: 52, bottom: -5, tilt: -6, layer: 3 },
	{ middle: 69, height: 36, width: 60, bottom: -9, tilt: 3, layer: 4 },
];
/** The last thing on the list has the table to itself. */
const ALONE: Seat = { middle: 60, height: 62, width: 78, bottom: -2, layer: 3 };
const AROUND_BAG: readonly Seat[] = [
	{ middle: 17, height: 44, width: 46, bottom: -5, tilt: -5, layer: 3 },
	{ middle: 80, height: 44, width: 50, bottom: -5, tilt: 4, layer: 3 },
	{ middle: 50, height: 30, width: 40, bottom: -8, layer: 4 },
];
/** Behind this line the screen ends. */
const RIGHT_EDGE = 98;

/**
 * The groceries themselves as the picture of the page. Each keeps its seat while others leave;
 * things in `leaving` drop off the table. `bag` puts them around the full shopping bag.
 */
export function StillLife({
	seats,
	leaving,
	bag = false,
	className,
}: {
	seats: readonly (Thing | undefined)[];
	leaving?: ReadonlySet<Thing>;
	bag?: boolean;
	className?: string;
}) {
	const alone = !bag && seats.filter(Boolean).length === 1;
	const photo = (thing: Thing, { middle, height, width: limit, bottom, tilt = 0, layer }: Seat) => {
		const width = Math.min(height * thingRatio(thing), limit);
		// A flat thing in the back row stands higher, or the front row would hide it.
		const lift = layer < 2 ? Math.max(0, height - width / thingRatio(thing)) * 0.55 : 0;
		return (
			// biome-ignore lint/performance/noImgElement: cut-outs in two prepared sizes; the image optimizer would only add a request.
			<img
				key={thing}
				src={thingUrl(thing, TABLE_BOX)}
				alt=""
				draggable={false}
				data-thing={thing}
				className={cn('thing-shadow', styles.thing, leaving?.has(thing) && styles.sold)}
				style={{
					width: `${width}%`,
					left: `${Math.min(Math.max(middle - width / 2, 0), RIGHT_EDGE - width)}%`,
					bottom: `${bottom + lift}%`,
					rotate: `${tilt}deg`,
					zIndex: layer,
				}}
			/>
		);
	};
	return (
		<div aria-hidden className={cn('relative', bag ? 'aspect-square' : 'aspect-8/5', className)}>
			{bag && photo('tote', { middle: 50, height: 98, width: 74, bottom: -3, layer: 2 })}
			{seats.map((thing, index) => {
				const place = alone ? ALONE : (bag ? AROUND_BAG : TABLE)[index];
				return thing && place && photo(thing, place);
			})}
		</div>
	);
}
