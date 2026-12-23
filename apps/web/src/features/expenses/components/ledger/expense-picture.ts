import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { expenseThing, type Thing } from '@/shared/things';

/** The object that stands for a whole category: "Wohnen" is a bunch of keys. */
export const CATEGORY_THINGS: Record<ExpenseCategory, Thing> = {
	groceries: 'tote',
	household: 'spray',
	housing: 'keys',
	leisure: 'popcorn',
	transport: 'bike',
	other: 'coins',
};

/** Loud ground behind the large picture of an expense; at night a deep tone of the same colour. */
export const CATEGORY_GROUNDS: Record<ExpenseCategory, string> = {
	groceries: 'bg-[#c6efa6] dark:bg-leaf',
	household: 'bg-[#cdc2ff] dark:bg-lilac',
	housing: 'bg-[#b3d7ff] dark:bg-sky',
	leisure: 'bg-[#ffb3c9] dark:bg-[#512b3d]',
	transport: 'bg-[#ffc48a] dark:bg-sand',
	other: 'bg-[#ffdc4f] dark:bg-lemon',
};

/** A long word may break with a hyphen; a shorter one goes to the next line whole. */
export const wordBreaks = (text: string) => /\S{10}/.test(text) && 'hyphens-auto';

/** The photo that fits the title, else the one of the category; a newer server may know more of those. */
export function expensePicture(description: string, category: ExpenseCategory): Thing {
	const thing = expenseThing(description);
	return thing === 'receipt' ? (CATEGORY_THINGS[category] ?? CATEGORY_THINGS.other) : thing;
}
