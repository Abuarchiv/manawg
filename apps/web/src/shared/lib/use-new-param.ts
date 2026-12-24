import { useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent } from 'react';

/** Opens a form for `?new=<kind>` once; the parameter goes, so a reload does not open it again. */
export function useNewParam(open: (kind: string) => void): void {
	const kind = useSearchParams().get('new');
	const onOpen = useEffectEvent(open);
	useEffect(() => {
		if (!kind) return;
		const url = new URL(window.location.href);
		url.searchParams.delete('new');
		window.history.replaceState(window.history.state, '', url);
		onOpen(kind);
	}, [kind]);
}
