import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { berlinDayKey } from '@/core/utils/berlin-day';

const MINUTE_MS = 60_000;
const dayOf = (time: number) => berlinDayKey(new Date(time));

let now = Date.now();
let today = now;

function read() {
	now = Date.now();
	if (dayOf(now) !== dayOf(today)) today = now;
}

function subscribe(notify: () => void) {
	const update = () => {
		read();
		notify();
	};
	read();
	const timer = setInterval(update, MINUTE_MS);
	const app = AppState.addEventListener('change', update);
	return () => {
		clearInterval(timer);
		app.remove();
	};
}

/**
 * A moment of the current day that changes only when the day does. The tabs stay mounted for days,
 * and the compiler keeps what a component made of `new Date()` until one of its inputs changes; so
 * everything that names a day takes this as an input.
 */
export const useToday = () => useSyncExternalStore(subscribe, () => today);

/** The current time to the minute, for "5 minutes ago". */
export const useNow = () => useSyncExternalStore(subscribe, () => now);
