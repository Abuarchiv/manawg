/**
 * A list for the shopping page waits in the tab's storage: it may be the text of a private
 * message, and whatever stands in the address reaches server logs.
 */
const KEY = 'manawg:handed-list';

export function handOverList(text: string): void {
	try {
		window.sessionStorage.setItem(KEY, text);
	} catch {
		// Storage is blocked: the shopping page then opens without the list.
	}
}

/** The list that was handed over, only once. */
export function takeHandedList(): string | null {
	try {
		const text = window.sessionStorage.getItem(KEY);
		window.sessionStorage.removeItem(KEY);
		return text;
	} catch {
		return null;
	}
}
