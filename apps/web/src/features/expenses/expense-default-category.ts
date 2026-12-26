import {
	DEFAULT_EXPENSE_CATEGORY,
	EXPENSE_CATEGORIES,
	type ExpenseCategory,
} from '@/features/expenses/expense-categories';
import { foldText } from '@/shared/i18n/lexicon/fold';
import type { Locale } from '@/shared/i18n/locale';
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
	['transport', ['fuel', 'bike', 'car', 'suitcase']],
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
			'coffee',
			'cocktail',
			'beer',
		],
	],
	[
		'household',
		[
			'pan',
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
function guessCategory(description: string, ui: Locale): ExpenseCategory | undefined {
	const thing = expenseThing(description, ui);
	const bought = groceryThing(description, ui) === thing;
	const guess = (bought ? BOUGHT : PAID).find(([, things]) => things.includes(thing));
	return guess?.[0] ?? (bought ? 'groceries' : undefined);
}

/** The category an imported row gets: nobody picked one, so only the words count. */
export function importCategory(description: string, ui: Locale): ExpenseCategory {
	return guessCategory(description, ui) ?? DEFAULT_EXPENSE_CATEGORY;
}

/** Narrows untrusted storage to a known category code. */
export function parseExpenseCategory(value: unknown): ExpenseCategory | null {
	return EXPENSE_CATEGORIES.find((code) => code === value) ?? null;
}

/** A description without numbers, punctuation and accents: "Müller 12.05." is "muller". */
const wordsOf = (description: string) =>
	foldText(description)
		.replace(/[^\p{L}]+/gu, ' ')
		.trim();

/**
 * The category a new expense starts with: the one of the member's latest expense with the same
 * description (case-insensitive, trimmed), else the one anyone in the flat last gave these words,
 * else the hint of the link that opened the form, else what the words say, else the last category
 * used in this flat, else "other". `expenses` is the loaded list, newest first.
 */
export function resolveDefaultCategory(input: {
	description: string;
	expenses: readonly CategorySource[];
	memberId: string;
	hint?: ExpenseCategory;
	lastCategory: ExpenseCategory | null;
	ui: Locale;
}): ExpenseCategory {
	const wanted = input.description.trim().toLowerCase();
	const words = wordsOf(input.description);
	const match =
		(wanted
			? input.expenses.find(
					(expense) =>
						expense.paidByMemberId === input.memberId &&
						expense.description.trim().toLowerCase() === wanted,
				)
			: undefined) ??
		(words ? input.expenses.find((expense) => wordsOf(expense.description) === words) : undefined);
	return (
		match?.category ??
		input.hint ??
		guessCategory(input.description, input.ui) ??
		input.lastCategory ??
		DEFAULT_EXPENSE_CATEGORY
	);
}
