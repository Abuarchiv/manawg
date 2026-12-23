import {
	DEFAULT_EXPENSE_CATEGORY,
	EXPENSE_CATEGORIES,
	type ExpenseCategory,
} from '@/features/expenses/expense-categories';
import { expenseThing, groceryThing, type Thing } from '@/shared/things';

interface CategorySource {
	description: string;
	category: ExpenseCategory;
	paidByMemberId: string;
}

type Guess = readonly [category: ExpenseCategory, things: readonly Thing[]];

/** Things from the shop that are not food. */
const BOUGHT: readonly Guess[] = [
	[
		'household',
		[
			'toiletpaper',
			'kitchenroll',
			'tissue',
			'dishsoap',
			'sponge',
			'cloth',
			'trashbag',
			'detergent',
			'spray',
			'soap',
			'shampoo',
			'toothpaste',
			'toothbrush',
			'tampons',
			'plaster',
			'bulb',
			'candle',
			'battery',
			'matches',
			'lighter',
			'plant',
		],
	],
	['leisure', ['pizza']],
	['other', ['cat', 'dog', 'flowers']],
];

/** Everything else a flat pays for. */
const PAID: readonly Guess[] = [
	['groceries', ['tote', 'netbag', 'cheese', 'cake']],
	['housing', ['keys', 'router', 'bulb', 'radiator', 'kettle']],
	['transport', ['fuel', 'bike', 'car', 'suitcase', 'travelbag']],
	[
		'leisure',
		[
			'popcorn',
			'gamepad',
			'dice',
			'disco',
			'bowling',
			'swimring',
			'remote',
			'burger',
			'fries',
			'sushi',
			'bowl',
			'coffeecup',
			'cocktail',
			'beer',
		],
	],
	[
		'household',
		[
			'pan',
			'lamp',
			'powerstrip',
			'washing',
			'wrench',
			'paint',
			'drill',
			'sofa',
			'mat',
			'linen',
			'towels',
			'duck',
			'shampoo',
			'printer',
			'vacuum',
			'toaster',
			'microwave',
		],
	],
];

/** What the words alone say, by way of the photo that stands for them: "Pizza" is leisure. */
function guessCategory(description: string): ExpenseCategory | undefined {
	const thing = expenseThing(description);
	const bought = groceryThing(description) === thing;
	const guess = (bought ? BOUGHT : PAID).find(([, things]) => things.includes(thing));
	return guess?.[0] ?? (bought ? 'groceries' : undefined);
}

/** Narrows untrusted storage to a known category code. */
export function parseExpenseCategory(value: unknown): ExpenseCategory | null {
	return EXPENSE_CATEGORIES.find((code) => code === value) ?? null;
}

/**
 * The category a new expense starts with: the one of the member's latest expense with the same
 * description (case-insensitive, trimmed), else the hint of the link that opened the form, else
 * what the words say, else the last category used in this flat, else "other". `expenses` is the
 * loaded list, newest first.
 */
export function resolveDefaultCategory(input: {
	description: string;
	expenses: readonly CategorySource[];
	memberId: string;
	hint?: ExpenseCategory;
	lastCategory: ExpenseCategory | null;
}): ExpenseCategory {
	const wanted = input.description.trim().toLowerCase();
	if (wanted) {
		const match = input.expenses.find(
			(expense) =>
				expense.paidByMemberId === input.memberId &&
				expense.description.trim().toLowerCase() === wanted,
		);
		if (match) return match.category;
	}
	return (
		input.hint ?? guessCategory(input.description) ?? input.lastCategory ?? DEFAULT_EXPENSE_CATEGORY
	);
}
