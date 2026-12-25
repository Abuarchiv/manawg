import { foldText } from '@/shared/i18n/lexicon/fold';
import { LEXICONS } from '@/shared/i18n/lexicon/index';
import type { Locale } from '@/shared/i18n/locale';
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
/** Preserved tomatoes show the photo of fresh ones but stand in another aisle; flats mix languages. */
const PRESERVED = Object.values(LEXICONS).flatMap(({ shopping }) =>
	shopping.preserved ? [shopping.preserved] : [],
);

export function aisleOf(name: string, ui: Locale): number {
	const folded = foldText(name);
	if (PRESERVED.some((pattern) => pattern.test(folded))) return PANTRY;
	const thing = groceryThing(name, ui);
	return (thing && AISLE_OF.get(thing)) ?? AISLES.length;
}

/**
 * The open rows in aisle order without rows moving while someone ticks them off: an order once
 * shown (`held`) stays, and what arrives later joins at the end until the page is opened again.
 */
export function holdAisleOrder<T extends { id: string; name: string }>(
	rows: readonly T[],
	held: readonly string[] | null,
	ui: Locale,
): T[] {
	if (!held) {
		if (rows.length < AISLE_ORDER_FROM) return [...rows];
		// Stable: inside an aisle the order stays.
		return rows
			.map((row) => ({ row, aisle: aisleOf(row.name, ui) }))
			.sort((a, b) => a.aisle - b.aisle)
			.map(({ row }) => row);
	}
	const place = new Map(held.map((id, index) => [id, index]));
	const at = (row: T) => place.get(row.id) ?? held.length;
	return [...rows].sort((a, b) => at(a) - at(b));
}
