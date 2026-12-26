import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { DESCRIPTION_MAX_LENGTH } from '@/features/expenses/expense-constants';
import type { Locale } from '@/shared/i18n/locale';

/** What `parseReceipt` read. */
export interface ReadReceipt {
	amountCents: number | null;
	merchant: string | null;
	date: string | null;
}

/** The values a receipt would put into the form; null leaves a field as it is. */
export interface ReceiptSuggestion {
	amountCents: number | null;
	description: string | null;
	/** YYYY-MM-DD */
	occurredOn: string | null;
}

export interface ReceiptFormValues {
	amountStr: string;
	description: string;
	occurredOn: string;
	/** The resident chose the day, so the receipt does not change it. */
	datePicked: boolean;
}

export const foundNothing = ({ amountCents, merchant, date }: ReadReceipt): boolean =>
	!amountCents && !merchant?.trim() && !date;

/** A typed title and a picked day win over the receipt. Null if it would change nothing. */
export function receiptSuggestion(
	receipt: ReadReceipt,
	current: ReceiptFormValues,
	locale: Locale,
): ReceiptSuggestion | null {
	const typed = parseEuroAmount(current.amountStr, locale);
	const amountCents =
		receipt.amountCents && (typed === null || eurosToCents(typed) !== receipt.amountCents)
			? receipt.amountCents
			: null;
	const description = current.description.trim()
		? null
		: receipt.merchant?.trim().slice(0, DESCRIPTION_MAX_LENGTH).trimEnd() || null;
	const day = receipt.date?.slice(0, 10) ?? null;
	const occurredOn = current.datePicked || day === current.occurredOn ? null : day;
	return amountCents || description || occurredOn ? { amountCents, description, occurredOn } : null;
}
