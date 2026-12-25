'use client';

import { useEffect, useRef } from 'react';
import { overlayNavigationPending } from '@/shared/lib/use-dismiss-on-back';

/**
 * Browser back / iOS edge swipe steps back within the wizard instead of leaving the page with its
 * input. While `active`, a marker entry sits in history (state copied so the Next router recognizes
 * it); a back navigation pops it, the hook pushes it again and calls `onBack`. If a pop lands on
 * another marked entry (the dialog's overlay marker), it is ignored.
 */
export function useImportBackGuard(active: boolean, onBack: () => void) {
	const onBackRef = useRef(onBack);
	const leavingRef = useRef(false);
	useEffect(() => {
		onBackRef.current = onBack;
	});
	useEffect(() => {
		if (!active) return;
		const pushGuard = () =>
			window.history.pushState({ ...window.history.state, importGuard: true }, '');
		pushGuard();
		function onPopState() {
			if (leavingRef.current) return;
			if (window.history.state?.importGuard) return;
			pushGuard();
			onBackRef.current();
		}
		window.addEventListener('popstate', onPopState);
		return () => {
			window.removeEventListener('popstate', onPopState);
			// Deferred so a concurrently started navigation can replace the state first.
			setTimeout(() => {
				if (leavingRef.current || overlayNavigationPending()) return;
				if (window.history.state?.importGuard) window.history.back();
			}, 50);
		};
	}, [active]);
	/**
	 * Leaves the wizard without leaving marker entries behind: pops the guard entry
	 * (and the dialog's, when open) back to the wizard's own entry, then replaces
	 * that one. Back from the target page skips the wizard.
	 */
	return (markerEntries: number, navigate: () => void) => {
		leavingRef.current = true;
		const onPop = () => {
			window.removeEventListener('popstate', onPop);
			navigate();
		};
		window.addEventListener('popstate', onPop);
		window.history.go(-markerEntries);
	};
}
