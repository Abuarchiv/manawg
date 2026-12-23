/**
 * Gives each item a seat and leaves it there: when one goes, a newcomer takes exactly that seat and
 * nothing else moves. `suits` names the seats an item fits best, in order of preference.
 */
export function seat<T extends string>(
	seats: readonly (T | undefined)[],
	{
		stays,
		waiting,
		suits,
	}: {
		stays: (item: T) => boolean;
		waiting: readonly T[];
		suits?: (item: T) => readonly number[];
	},
): (T | undefined)[] {
	const next = seats.map((item) => (item !== undefined && stays(item) ? item : undefined));
	const place = (item: T, seats: readonly number[]) => {
		const free = seats.find((index) => next[index] === undefined);
		if (free !== undefined && !next.includes(item)) next[free] = item;
	};
	if (suits) for (const item of waiting) place(item, suits(item));
	for (const item of waiting) place(item, [...next.keys()]);
	return next;
}
