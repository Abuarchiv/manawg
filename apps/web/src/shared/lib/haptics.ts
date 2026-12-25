/**
 * Haptic feedback: the Vibration API, on an iPhone the tick of a system switch. Nothing happens on
 * most desktops and with prefers-reduced-motion.
 */

type HapticIntent = 'light' | 'medium' | 'heavy' | 'selection';

const PATTERNS: Readonly<Record<HapticIntent, number | readonly number[]>> = {
	light: 15,
	medium: 25,
	heavy: 40,
	selection: [10, 30, 10],
};

function prefersReducedMotion(): boolean {
	if (typeof window === 'undefined' || !window.matchMedia) return false;
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Safari has no Vibration API, but flipping a native switch ticks, also one nobody sees. */
function flipHiddenSwitch(): void {
	const label = document.createElement('label');
	label.hidden = true;
	const input = document.createElement('input');
	input.type = 'checkbox';
	input.setAttribute('switch', '');
	label.append(input);
	document.head.append(label);
	// An open sheet would take this click outside of it as the wish to close.
	const keepQuiet = (event: Event) => event.stopImmediatePropagation();
	window.addEventListener('click', keepQuiet, true);
	label.click();
	window.removeEventListener('click', keepQuiet, true);
	label.remove();
}

export function haptic(intent: HapticIntent = 'light'): void {
	if (typeof navigator === 'undefined' || prefersReducedMotion()) return;
	if (!('vibrate' in navigator)) {
		if ('switch' in HTMLInputElement.prototype) flipHiddenSwitch();
		return;
	}
	const pattern = PATTERNS[intent];
	try {
		navigator.vibrate(pattern as number | number[]);
	} catch {
		// vibrate can throw on some browsers when called from non-user gesture
	}
}
