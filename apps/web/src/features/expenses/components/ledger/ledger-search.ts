import { currencySign } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { matchesExpenseQuery } from '@/features/expenses/expense-filter';
import type { Expense } from '@/features/expenses/expense-types';

/**
 * "38,64", "38.64", "38,6" and "38" find 38.64, "1280" finds 1280 yen. With three decimals
 * "1.250" may be typed for either 1250 or 1.25.
 */
function isAmount(word: string, amount: number, currency: string): boolean {
	const digits = currencyDigits(currency);
	const { sign } = currencySign(currency, 'en');
	const isMark = (text: string) => text === currency || text.toLowerCase() === sign.toLowerCase();
	if (isMark(word)) return true;
	const bare = word.endsWith(sign)
		? word.slice(0, -sign.length)
		: word.startsWith(sign)
			? word.slice(sign.length)
			: word;
	const ungrouped = bare.replace(/[.,](?=\d{3}(?!\d))/g, '');
	const unit = 10 ** digits;
	const fraction = String(amount % unit).padStart(digits, '0');
	const pattern = new RegExp(digits ? `^(\\d+)(?:[.,](\\d{0,${digits}}))?$` : '^(\\d+)$');
	return (digits === 3 ? [bare, ungrouped] : [ungrouped]).some((text) => {
		const typed = pattern.exec(text);
		return (
			!!typed &&
			Number(typed[1]) === Math.floor(amount / unit) &&
			fraction.startsWith(typed[2] ?? '')
		);
	});
}

/** Every word has to match what the row shows: its text, or the amount. */
export function matchesLedgerQuery(
	expense: Expense,
	query: string,
	payerName: (memberId: string) => string,
	categoryLabel: (category: ExpenseCategory) => string,
): boolean {
	const words = query
		.split(/\s+/)
		.filter((word) => !isAmount(word, expense.amountCents, expense.currency));
	return matchesExpenseQuery(expense, words.join(' '), payerName, categoryLabel);
}
