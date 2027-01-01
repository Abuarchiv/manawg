import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { dayKeyOf } from '@/core/utils/flat-day';
import { todayInputValue } from '@/core/utils/local-date';
import { useFlat } from '~/lib/session';

const MINUTE_MS = 60_000;

let now = Date.now();
let today = now;

function read() {
	now = Date.now();
}

function todayIn(zone: string) {
	const [a, b] = [new Date(now), new Date(today)];
	if (dayKeyOf(a, zone) !== dayKeyOf(b, zone) || todayInputValue(a) !== todayInputValue(b)) {
		today = now;
	}
	return today;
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
 * A moment of the flat's current day that changes only when the day does, there or on the device. The tabs stay mounted for days,
 * and the compiler keeps what a component made of `new Date()` until one of its inputs changes; so
 * everything that names a day takes this as an input.
 */
export function useToday() {
	const { timeZone } = useFlat();
	return useSyncExternalStore(subscribe, () => todayIn(timeZone));
}

/** The current time to the minute, for "5 minutes ago". */
export const useNow = () => useSyncExternalStore(subscribe, () => now);
