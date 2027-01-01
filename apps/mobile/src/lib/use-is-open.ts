import { useCallback, useEffect, useRef } from 'react';

/**
 * Whether the sheet is still there, asked after an answer has come. It can be closed while something
 * is being saved: going back then would leave the page below, and an error would reach nobody.
 */
export function useIsOpen(): () => boolean {
	const open = useRef(true);
	useEffect(() => {
		open.current = true;
		return () => {
			open.current = false;
		};
	}, []);
	return useCallback(() => open.current, []);
}
