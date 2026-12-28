/**
 * Mapping key for a payer the source does not name (an OCR line without a payer); the UI shows
 * `common.unknownPerson`. A control character, so no CSV or OCR name can equal it (`parseCsv`
 * strips it, the OCR payer pattern allows letters only).
 */
export const UNKNOWN_NAME = '\u001F';

export interface ParsedSplit {
	memberName: string;
	amountCents: number;
}

export interface ParsedExpense {
	date: string;
	description: string;
	amountCents: number;
	/** A supported ISO code; `amountCents` counts its smallest unit. */
	currency: string;
	paidByName: string;
	splits: ParsedSplit[];
	warnings: string[];
	/** Starts unchecked in the preview: a single line beside the total of a receipt. */
	unselected?: true;
}

/** A CSV data row the parser could not turn into an expense; `line` is the 1-based file line. */
export interface RejectedRow {
	line: number;
	reason:
		| 'date_invalid'
		| 'amount_invalid'
		| 'no_participants'
		| 'payer_missing'
		| 'multiple_payers'
		| 'income_unsupported'
		| 'currency_unsupported';
	/** Row description, plus the offending currency for `currency_unsupported`. */
	description: string;
}

export type ImportSource =
	| 'splitwise_csv'
	| 'splid_csv'
	| 'tricount_csv'
	| 'settleup_csv'
	| 'ocr_screenshot'
	| 'manual';
