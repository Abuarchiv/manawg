import { useEffect, useRef } from 'react';
import { type Thing, thingUrl } from '@/shared/things';

/** Photos of what a page shows without a connection: the lost connection and a day with no chores. */
const KEPT: readonly Thing[] = ['router', 'sofa', 'box'];

const isThing = (target: EventTarget | null): target is HTMLImageElement =>
	target instanceof HTMLImageElement && target.src.includes('/things/');

/** Address of the small photo of the same thing, if this is the large one. */
function smallUrl(src: string | null | undefined): string | undefined {
	const thing = src?.match(/^\/things\/large\/(\w+)\.avif$/)?.[1];
	return thing && thingUrl(thing as Thing);
}

/**
 * Fetches those photos while there is a connection. A large photo that does not arrive is replaced by
 * the small one, which a list has often loaded before. Any other leaves its place empty instead of the
 * broken picture of the browser. Both are asked for again once online.
 */
export function useOfflinePhotos(online: boolean): void {
	const kept = useRef<HTMLImageElement[]>([]);
	/** Photos that did not arrive, with the address to ask for again. */
	const lost = useRef(new Map<HTMLImageElement, string>());

	useEffect(() => {
		kept.current = KEPT.flatMap((thing) => [
			thingUrl(thing),
			thingUrl(thing, Number.POSITIVE_INFINITY),
		]).map((src) => Object.assign(new Image(), { fetchPriority: 'low', src }));
		const replace = (image: HTMLImageElement) => {
			const src = image.getAttribute('src') ?? '';
			const small = smallUrl(src);
			// A small photo in place of a large one keeps the address of the large one.
			if (small || smallUrl(lost.current.get(image)) !== src) lost.current.set(image, src);
			if (small) image.src = small;
			else image.style.visibility = 'hidden';
		};
		const onError = (event: Event) => {
			if (isThing(event.target)) replace(event.target);
		};
		const onLoad = (event: Event) => {
			const image = event.target;
			if (!isThing(image) || !lost.current.has(image)) return;
			image.style.visibility = '';
			if (smallUrl(lost.current.get(image)) !== image.getAttribute('src'))
				lost.current.delete(image);
		};
		for (const image of document.images)
			if (isThing(image) && image.complete && image.naturalWidth === 0) replace(image);
		// Neither event bubbles, but both pass the document on their way down.
		document.addEventListener('error', onError, true);
		document.addEventListener('load', onLoad, true);
		return () => {
			document.removeEventListener('error', onError, true);
			document.removeEventListener('load', onLoad, true);
		};
	}, []);

	useEffect(() => {
		if (!online) return;
		for (const [image, src] of lost.current) {
			if (!image.isConnected) lost.current.delete(image);
			else image.src = src;
		}
	}, [online]);
}
