import { useEffect, useRef } from 'react';
import { type Thing, thingUrl } from '@/shared/things';

/** Photos of what a page shows without a connection: the lost connection and a day with no chores. */
const KEPT: readonly Thing[] = ['router', 'sofa', 'box'];

const isThing = (target: EventTarget | null): target is HTMLImageElement =>
	target instanceof HTMLImageElement && target.src.includes('/things/');

/**
 * Fetches those photos while there is a connection. Any other photo that does not arrive leaves its
 * place empty instead of the broken picture of the browser, and is asked for again once online.
 */
export function useOfflinePhotos(online: boolean): void {
	const kept = useRef<HTMLImageElement[]>([]);
	const lost = useRef(new Set<HTMLImageElement>());

	useEffect(() => {
		kept.current = KEPT.map((thing) =>
			Object.assign(new Image(), { fetchPriority: 'low', src: thingUrl(thing) }),
		);
		const hide = (image: HTMLImageElement) => {
			image.style.visibility = 'hidden';
			lost.current.add(image);
		};
		const onError = (event: Event) => {
			if (isThing(event.target)) hide(event.target);
		};
		const onLoad = (event: Event) => {
			if (!isThing(event.target) || !lost.current.delete(event.target)) return;
			event.target.style.visibility = '';
		};
		for (const image of document.images)
			if (isThing(image) && image.complete && image.naturalWidth === 0) hide(image);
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
		for (const image of lost.current) {
			if (!image.isConnected) lost.current.delete(image);
			else image.setAttribute('src', image.src);
		}
	}, [online]);
}
