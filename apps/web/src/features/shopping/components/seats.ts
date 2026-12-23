import { groceryThing, type Thing, thingRatio } from '@/shared/things';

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

/** Needed at home, but not what a table full of groceries looks like. */
const NOT_FOOD: ReadonlySet<Thing> = new Set<Thing>([
	'trashbag',
	'toiletpaper',
	'dishsoap',
	'detergent',
	'tissue',
	'sponge',
	'spray',
	'shampoo',
	'toothpaste',
	'toothbrush',
	'bulb',
]);
/** With this many kinds of food, the picture shows food only. */
const ENOUGH_FOOD = 3;

/** The different things with these names, in their order; names without a photo are left out. */
export function thingsOf(items: readonly { name: string }[]): Thing[] {
	const things = items.map((item) => groceryThing(item.name));
	return [...new Set(things.filter((thing) => thing !== undefined))];
}

/** Seats on the table: three in the back for tall things, two in front for wide ones. */
export const TABLE_SEATS = 5;
const BACK = [2, 0, 1];
const FRONT = [4, 3];

/** The table after a change of the list: who sat there stays as long as it is still to buy. */
export function setTable(
	seats: readonly (Thing | undefined)[],
	items: readonly { name: string }[],
): (Thing | undefined)[] {
	const things = thingsOf(items);
	const food = things.filter((thing) => !NOT_FOOD.has(thing));
	return seat(seats, {
		stays: (thing) => things.includes(thing),
		waiting: food.length >= ENOUGH_FOOD ? food : [...new Set([...food, ...things])],
		suits: (thing) => (thingRatio(thing) < 0.95 ? BACK : FRONT),
	});
}
