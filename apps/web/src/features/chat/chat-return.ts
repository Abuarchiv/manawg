interface HistoryEntryLike {
	index: number;
	url: string | null;
}

interface NavigationLike {
	currentEntry: HistoryEntryLike | null;
	entries: () => HistoryEntryLike[];
}

const pathOf = (url: string) => new URL(url, 'http://localhost').pathname;

/**
 * How far back the last page of the flat before the chat lies; 0 when the chat was opened directly.
 * Entries of the chat itself (a jump to a message, an overlay) are skipped.
 */
export function stepsBack(
	entries: readonly HistoryEntryLike[],
	currentIndex: number,
	baseHref: string,
): number {
	const previous = entries.findLast(
		(entry) =>
			entry.index < currentIndex && entry.url !== null && pathOf(entry.url) !== `${baseHref}/chat`,
	);
	if (!previous?.url) return 0;
	const path = pathOf(previous.url);
	const inFlat = path === baseHref || path.startsWith(`${baseHref}/`);
	return inFlat ? currentIndex - previous.index : 0;
}

export function stepsBackFromChat(baseHref: string): number {
	const { navigation } = window as Window & { navigation?: NavigationLike };
	if (navigation?.currentEntry) {
		return stepsBack(navigation.entries(), navigation.currentEntry.index, baseHref);
	}
	// Without the Navigation API: the document was loaded on another page of the app, so there is one.
	const [load] = performance.getEntriesByType('navigation');
	return load && pathOf(load.name) !== window.location.pathname ? 1 : 0;
}
