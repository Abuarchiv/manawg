import { groceryThing, type Thing } from '@/shared/things';

/** Fewer open items keep the order they were added in. */
const AISLE_ORDER_FROM = 6;

/** The way through a supermarket; whatever has no place here comes last. */
const AISLES: readonly (readonly Thing[])[] = [
	// Fruit and vegetables
	[
		'apple',
		'pear',
		'bananas',
		'strawberry',
		'blueberries',
		'raspberries',
		'mango',
		'kiwi',
		'melon',
		'orange',
		'grapes',
		'pineapple',
		'lemon',
		'avocado',
		'tomatoes',
		'cucumber',
		'pepper',
		'salad',
		'carrot',
		'potatoes',
		'onions',
		'garlic',
		'ginger',
		'zucchini',
		'eggplant',
		'broccoli',
		'cauliflower',
		'leek',
		'mushroom',
		'corn',
		'basil',
	],
	// Bread
	['bread', 'croissant', 'wrap'],
	// Chilled and frozen
	[
		'milk',
		'yoghurt',
		'butter',
		'cheese',
		'eggs',
		'tofu',
		'hummus',
		'meat',
		'chicken',
		'fish',
		'salami',
		'ham',
		'sausages',
		'pizza',
		'fries',
		'icecream',
	],
	// Pantry
	[
		'oatmilk',
		'muesli',
		'pasta',
		'rice',
		'lentils',
		'tin',
		'flour',
		'salt',
		'cinnamon',
		'oil',
		'vinegar',
		'soysauce',
		'ketchup',
		'mustard',
		'pesto',
		'jam',
		'honey',
		'peanutbutter',
		'chocspread',
		'coffee',
		'tea',
		'chocolate',
		'cookies',
		'nuts',
		'gummybears',
		'chips',
		'popcorn',
	],
	// Drinks
	['water', 'juice', 'can', 'icedtea', 'beer', 'wine', 'cocktail'],
	// Household and drugstore
	[
		'toiletpaper',
		'kitchenroll',
		'tissue',
		'dishsoap',
		'detergent',
		'spray',
		'sponge',
		'cloth',
		'trashbag',
		'soap',
		'shampoo',
		'toothpaste',
		'toothbrush',
		'tampons',
		'plaster',
		'bulb',
		'battery',
		'candle',
		'matches',
		'lighter',
	],
];
const AISLE_OF = new Map(AISLES.flatMap((things, aisle) => things.map((thing) => [thing, aisle])));
const PANTRY = 3;
/** Preserved tomatoes show the photo of fresh ones but stand in another aisle. */
const PRESERVED =
	/passiert|passata|tomatenmark|dosentomate|geschälte|tomato (paste|puree)|tomate (frito|triturado)/i;

export function aisleOf(name: string): number {
	if (PRESERVED.test(name)) return PANTRY;
	const thing = groceryThing(name);
	return (thing && AISLE_OF.get(thing)) ?? AISLES.length;
}

/**
 * The open rows in aisle order without rows moving while someone ticks them off: an order once
 * shown (`held`) stays, and what arrives later joins at the end until the page is opened again.
 */
export function holdAisleOrder<T extends { id: string; name: string }>(
	rows: readonly T[],
	held: readonly string[] | null,
): T[] {
	if (!held) {
		if (rows.length < AISLE_ORDER_FROM) return [...rows];
		// Stable: inside an aisle the order stays.
		return rows
			.map((row) => ({ row, aisle: aisleOf(row.name) }))
			.sort((a, b) => a.aisle - b.aisle)
			.map(({ row }) => row);
	}
	const place = new Map(held.map((id, index) => [id, index]));
	const at = (row: T) => place.get(row.id) ?? held.length;
	return [...rows].sort((a, b) => at(a) - at(b));
}
