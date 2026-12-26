import { useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent } from 'react';

/**
 * Opens a form for `?new=<kind>` once; the parameter goes, so a reload does not open it again.
 * Another `param` hands over its own value, once the page is `ready` for it.
 */
export function useNewParam(open: (value: string) => void, param = 'new', ready = true): void {
	const value = useSearchParams().get(param);
	const onOpen = useEffectEvent(open);
	useEffect(() => {
		if (!value || !ready) return;
		const url = new URL(window.location.href);
		url.searchParams.delete(param);
		window.history.replaceState(window.history.state, '', url);
		onOpen(value);
	}, [value, param, ready]);
}
