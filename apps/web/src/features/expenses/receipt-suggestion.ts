import { parseAmount } from '@/core/utils/amount';
import { yearIfFar } from '@/core/utils/time';
import { DESCRIPTION_MAX_LENGTH } from '@/features/expenses/expense-constants';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { dayMonthOptions, type Locale } from '@/shared/i18n/locale';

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

/** A typed title and a picked day win over the receipt. Null if it would change nothing. */
export function receiptSuggestion(
	receipt: ReadReceipt,
	current: ReceiptFormValues,
	currency: string,
	locale: Locale,
): ReceiptSuggestion | null {
	const typed = parseAmount(current.amountStr, currency, locale);
	const amountCents =
		receipt.amountCents && typed !== receipt.amountCents ? receipt.amountCents : null;
	const description = current.description.trim()
		? null
		: receipt.merchant?.trim().slice(0, DESCRIPTION_MAX_LENGTH).trimEnd() || null;
	const day = receipt.date?.slice(0, 10) ?? null;
	const occurredOn = current.datePicked || day === current.occurredOn ? null : day;
	return amountCents || description || occurredOn ? { amountCents, description, occurredOn } : null;
}

/** What there is to say about a read receipt. It "matches" only if its amount was read. */
export function receiptOutcome(
	receipt: ReadReceipt,
	current: ReceiptFormValues,
	currency: string,
	locale: Locale,
) {
	const suggestion = receiptSuggestion(receipt, current, currency, locale);
	if (suggestion) return { kind: 'offer' as const, suggestion };
	return { kind: receipt.amountCents ? ('matches' as const) : ('nothing' as const) };
}

/** A day long ago names its year, so that it does not pass for a recent one. */
export function receiptDay(day: string, locale: Locale, now: Date): string {
	const date = new Date(day);
	return dateTimeFormat(locale, {
		...dayMonthOptions(locale),
		...yearIfFar(date, now),
		timeZone: 'UTC',
	}).format(date);
}
