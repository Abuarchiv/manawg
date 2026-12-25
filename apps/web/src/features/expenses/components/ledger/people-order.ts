/** Everyone keeps the same place on every screen: the viewer first, then the list of members. */
export function meFirst<T>(
	items: readonly T[],
	memberId: (item: T) => string,
	memberIds: readonly string[],
	me: string,
): T[] {
	const place = (item: T) => {
		const id = memberId(item);
		if (id === me) return -1;
		const index = memberIds.indexOf(id);
		return index < 0 ? memberIds.length : index;
	};
	return items.toSorted((a, b) => place(a) - place(b));
}
