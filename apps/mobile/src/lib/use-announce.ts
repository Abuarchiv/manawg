import { useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Has the screen reader say a text that changes away from its focus. iOS has no live regions, and
 * the role `alert` alone says nothing there. `atOnce` is for a text that only appears to be read.
 */
export function useAnnounce(text: string | null | undefined, atOnce = false): void {
	const said = useRef(atOnce ? null : text);
	useEffect(() => {
		if (text && text !== said.current) AccessibilityInfo.announceForAccessibility(text);
		said.current = text;
	}, [text]);
}
