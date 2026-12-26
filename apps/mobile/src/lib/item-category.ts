import type { ExpenseCategory } from '@/features/expenses/expense-categories';

/** Word beginnings in German, English and Spanish; the first match wins. */
type Rule<T> = readonly [T, RegExp];

const word = (starts: string) => new RegExp(`(?:^|[^\\p{L}])(?:${starts})`, 'iu');
/** German puts the telling part last („Haustürschlüssel“), so these match inside a word too. */
const part = (parts: string) => new RegExp(parts, 'iu');

const GUESSES: Rule<ExpenseCategory>[] = [
	['groceries', part('einkauf|supermarkt|lebensmittel|grocer|supermercado|la compra')],
	['groceries', word('rewe|lidl|aldi|edeka|penny|netto|kaufland|mercadona|tesco')],
	['housing', part('miete|strom|internet|wlan|nebenkosten|rundfunk|electric|alquiler')],
	['housing', word('gas(?!\\p{L})|rent(?!\\p{L})|wifi|luz(?!\\p{L})|gez(?!\\p{L})')],
	[
		'household',
		part('putzmittel|spülmittel|klopapier|toilettenpapier|waschmittel|cleaning|limpieza'),
	],
	['leisure', part('pizza|restaurant|kino|konzert|cinema|concert|cena')],
	['transport', part('benzin|taxi|fahrkarte|parkticket|fuel|gasolina')],
	['transport', word('uber(?!\\p{L})|bahn(?!\\p{L})|tanken')],
];

function match<T>(rules: Rule<T>[], text: string): T | undefined {
	return rules.find(([, pattern]) => pattern.test(text))?.[0];
}

/** A starting category from the words of the description, for people without a matching expense. */
export function guessCategory(description: string): ExpenseCategory {
	return match(GUESSES, description) ?? 'other';
}
