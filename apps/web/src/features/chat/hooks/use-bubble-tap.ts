import { type MouseEvent, type PointerEvent, useEffect, useRef } from 'react';

/** A second tap within this time likes the message instead of opening its menu. */
const DOUBLE_TAP_MS = 280;

/** One tap opens the menu of a message, two like it. While writing, a tap only puts the keyboard away. */
export function useBubbleTap({
	swallowsClick,
	onMenu,
	onLike,
}: {
	/** True for the click that ends a swipe or a long press. */
	swallowsClick: () => boolean;
	onMenu: () => void;
	onLike: () => void;
}) {
	const timer = useRef<number | undefined>(undefined);
	const keyboardWasOpen = useRef(false);
	useEffect(() => () => window.clearTimeout(timer.current), []);

	function clear() {
		window.clearTimeout(timer.current);
		timer.current = undefined;
	}

	return {
		onPointerDown(event: PointerEvent) {
			// Read before the tap itself moves the focus.
			keyboardWasOpen.current =
				event.pointerType !== 'mouse' && document.activeElement instanceof HTMLTextAreaElement;
		},
		onClick(event: MouseEvent) {
			if (swallowsClick()) return;
			// The keyboard and screen readers have no double tap to wait for.
			if (event.detail === 0) {
				onMenu();
				return;
			}
			if (timer.current !== undefined) {
				clear();
				onLike();
				return;
			}
			timer.current = window.setTimeout(() => {
				clear();
				if (!keyboardWasOpen.current) onMenu();
				else if (document.activeElement instanceof HTMLTextAreaElement)
					document.activeElement.blur();
			}, DOUBLE_TAP_MS);
		},
		onContextMenu(event: MouseEvent) {
			event.preventDefault();
			clear();
			onMenu();
		},
	};
}
