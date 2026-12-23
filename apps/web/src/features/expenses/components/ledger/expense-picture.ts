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

/** Ground of the one large card or sheet head about money. */
export const MONEY_GROUND = 'bg-post-expense text-[#17181a] dark:text-foreground';

/** A long word may break with a hyphen; a shorter one goes to the next line whole. */
export const wordBreaks = (text: string) => /\S{10}/.test(text) && 'hyphens-auto';

/** The photo that fits the title, else the one of the category; a newer server may know more of those. */
export function expensePicture(description: string, category: ExpenseCategory): Thing {
	const thing = expenseThing(description);
	return thing === 'receipt' ? (CATEGORY_THINGS[category] ?? CATEGORY_THINGS.other) : thing;
}
