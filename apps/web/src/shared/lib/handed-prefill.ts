/**
 * Text of a pinboard post or chat message that goes on into a form waits in the tab's storage:
 * it may be private, and whatever stands in an address reaches server logs. The address only
 * carries `?handed=1`.
 */
const KEY = 'manawg:handed-prefill';
export const HANDED_PARAM = 'handed';

export type HandedPrefill =
	| { target: 'shopping'; text: string; list: boolean }
	| { target: 'chore'; title: string }
	| { target: 'expense'; desc: string; amount: string | null };

export function handOver(prefill: HandedPrefill): void {
	try {
		window.sessionStorage.setItem(KEY, JSON.stringify(prefill));
	} catch {
		// Storage is blocked: the target page then opens without the text.
	}
}

/** What was handed over to this target, only once. */
export function takeHanded<T extends HandedPrefill['target']>(
	target: T,
): Extract<HandedPrefill, { target: T }> | null {
	try {
		const raw = window.sessionStorage.getItem(KEY);
		window.sessionStorage.removeItem(KEY);
		const prefill = raw ? (JSON.parse(raw) as HandedPrefill) : null;
		return prefill?.target === target ? (prefill as Extract<HandedPrefill, { target: T }>) : null;
	} catch {
		return null;
	}
}
