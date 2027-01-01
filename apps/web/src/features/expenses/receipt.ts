import { DESCRIPTION_MAX_LENGTH } from '@/features/expenses/expense-constants';
import { lexiconOrder } from '@/shared/i18n/lexicon';
import { foldText, wordPattern } from '@/shared/i18n/lexicon/fold';
import type { Lexicon } from '@/shared/i18n/lexicon/types';
import { DEFAULT_LOCALE, type Locale } from '@/shared/i18n/locale';
import { allCurrencyWords } from '@/shared/lib/currency-words';
import { parseDayMonthYear } from './import-csv-helpers';
import type { ParsedExpense } from './import-parsers';
import { UNKNOWN_NAME } from './import-types';
import { type AmountFormat, amountFormat, DATE_PATTERN, readAmount } from './receipt-amounts';

// Receipt lines are short; longer lines are noise and would make the boundary regexes expensive.
const MAX_OCR_LINE_LENGTH = 1000;
const ISO_DATE_PATTERN = /(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/;
// A tax class letter printed onto the price: "4,99C".
const GLUED_TAX_CLASS = /(?<=\d[.,]\d{2})[A-G](?![\p{L}\d])/gu;
const DAY_MS = 86_400_000;
// A shop type that holds a payment word, in folded text.
const SHOP_TYPE = /(?<!\p{L})cash ?(?:&|\+|and|e) ?carry(?!\p{L})/gu;

/** How shops write the dollar of their own country, without the "$". */
const OWN_DOLLAR: Record<string, string> = {
	AUD: 'AU?',
	BRL: 'R',
	CAD: 'CA?',
	HKD: 'HK',
	MXN: 'MX',
	NZD: 'NZ',
	SGD: 'SG?',
	TWD: 'NT',
	USD: 'US',
};

/** The line with "R$ 12,50" as "BRL 12,50": a letter before "$" otherwise marks a foreign amount. */
function withOwnCode(line: string, currency: string): string {
	const country = OWN_DOLLAR[currency];
	if (!country) return line;
	return line.replace(new RegExp(`(?<!\\p{L})${country}\\$\\s*(?=\\d)`, 'giu'), `${currency} `);
}

/**
 * The date written in a line. A day-month-year token also reads version numbers and best-before
 * dates, so it must lie within the past year; ISO dates are unambiguous and always count. Shops in
 * the United States put the month first.
 */
function readDate(line: string, now: Date, currency: string): string | null {
	const iso = line.match(ISO_DATE_PATTERN);
	if (iso) {
		const [, year = '', month = '', day = ''] = iso;
		return parseDayMonthYear(day, month, year);
	}
	const [, first = '', second = '', year = ''] = line.match(DATE_PATTERN) ?? [];
	if (!year) return null;
	const dayFirst = parseDayMonthYear(first, second, year);
	const dates =
		currency === 'USD' ? [parseDayMonthYear(second, first, year), dayFirst] : [dayFirst];
	const recent = (date: string | null) => {
		if (!date) return false;
		const age = Math.floor(now.getTime() / DAY_MS) - Math.floor(Date.parse(date) / DAY_MS);
		// East of Greenwich the local date may already be tomorrow in UTC.
		return age >= -1 && age <= 366;
	};
	return dates.find(recent) ?? null;
}

type LabelKey = 'total' | 'subtotal' | 'ignore';

const labels = (lexicon: Lexicon): readonly string[] =>
	(['total', 'subtotal', 'ignore'] satisfies LabelKey[]).flatMap((key) => lexicon.receipts[key]);

/** The `ignoreAtHome` words that apply to this receipt. */
function atHomeWords(locale: Locale, foldedText: string): string[] {
	const all = lexiconOrder(locale);
	return all.flatMap((lexicon, index) => {
		const own = lexicon.receipts.ignoreAtHome;
		if (!own || index === 0) return own ?? [];
		const elsewhere = new Set(all.filter((other) => other !== lexicon).flatMap(labels));
		const evidence = labels(lexicon).filter((word) => !elsewhere.has(word));
		const found = new RegExp(wordPattern(evidence.map((word) => foldText(word))), 'u');
		return found.test(foldedText) ? own : [];
	});
}

function receiptPatterns(locale: Locale, foldedText: string, format: AmountFormat) {
	const words = (key: keyof Lexicon['receipts']) =>
		lexiconOrder(locale).flatMap((lexicon) => lexicon.receipts[key] ?? []);
	const folded = (key: keyof Lexicon['receipts']) =>
		wordPattern(words(key).map((w) => foldText(w)));
	const paidBy = `${wordPattern(words('paidBy'))}\\s*`;
	const ignore = folded('ignore');
	const payment = wordPattern(
		[...words('paidBy'), ...words('paymentMeans')].map((word) => foldText(word)),
	);
	const atHome = atHomeWords(locale, foldedText);
	const alone = [
		...lexiconOrder(locale).flatMap((lexicon) => lexicon.receipts.ignoreAlone ?? []),
		...atHome,
	];
	const currencies = [...allCurrencyWords(lexiconOrder(locale)), ...format.marks];
	const currency = wordPattern(currencies.map((word) => foldText(word)));
	// Polish "do ust" is "for the lips".
	const taxes = lexiconOrder(locale).flatMap((lexicon) => lexicon.receipts.taxLabels ?? []);
	const tax = `(?<!do )${wordPattern(taxes.map((word) => foldText(word)))}`;
	const [own] = lexiconOrder(locale);
	const qualifying = [...words('ignore'), ...atHome, ...taxes];
	return {
		format,
		taxLine: new RegExp(
			// Beside a rate, or with only tax class letters and the currency.
			`${tax}[\\s.:=@(]*(?:[a-g][\\s.:=@(]+)?\\d{1,2}(?:[.,]\\d{1,2})?\\s*%|%[^\\d]{0,12}${tax}|^[^\\p{L}]*${tax}(?:[^\\p{L}]+(?:${currency}|[a-g](?!\\p{L})))*[^\\p{L}]*$`,
			'u',
		),
		// Such a word with nothing but its amount and currency beside it.
		ignoredAlone: new RegExp(
			`^[^\\p{L}]*${wordPattern(alone.map((word) => foldText(word)))}(?:[^\\p{L}]+${currency})?[^\\p{L}]*$`,
			'u',
		),
		subtotal: new RegExp(folded('subtotal'), 'u'),
		paymentWords: new RegExp(payment, 'gu'),
		total: new RegExp(folded('total'), 'u'),
		// A total label with nothing but its amount and currency: what a payment line repeats.
		bareTotal: new RegExp(
			`^[^\\p{L}]*${folded('total')}(?:[^\\p{L}]+${currency})*[^\\p{L}]*$`,
			'u',
		),
		qualifying: new RegExp(wordPattern(qualifying.map((word) => foldText(word))), 'u'),
		// Matched against the line as written, at its start.
		ownIgnored: new RegExp(
			`^[^\\p{L}]*(?:\\p{L}[^\\p{L}]+)?${wordPattern(own?.receipts.ownIgnore ?? [])}`,
			'u',
		),
		// At the start of a line, behind at most a tax class letter, or beside a tax rate. Further
		// back these words are part of a name ("Sushi Bar"). An item that starts with one of them
		// ("Bar of soap") is dropped: what follows a real label is too varied to tell them apart.
		ignored: new RegExp(`^[^\\p{L}]*(?:\\p{L}[^\\p{L}]+)?${ignore}|%.*${ignore}|${ignore}.*%`, 'u'),
		payer: new RegExp(`${paidBy}(\\p{L}[\\p{L}\\s-]{1,40})`, 'iu'),
		payerText: new RegExp(`${paidBy}[\\p{L}\\s-]+`, 'iu'),
		// Matched against the folded name: receipts print capitals and OCR drops accents.
		paymentMeans: new RegExp(`^(?:${folded('paymentMeans')}|${ignore})`, 'u'),
	};
}

type ReceiptPatterns = ReturnType<typeof receiptPatterns>;

function readPayer(line: string, patterns: ReceiptPatterns): string | null {
	const name = line.match(patterns.payer)?.[1]?.trim();
	return name && !patterns.paymentMeans.test(foldText(name)) ? name : null;
}

/** Nothing but payment words and a masked card number: "Paid by Visa *1234". */
function isPaymentLine(folded: string, patterns: ReceiptPatterns): boolean {
	// One mask character per round: a nested "+" backtracks exponentially on a "*****" separator.
	const unmasked = folded.replace(/(?:[*x•#][\s-]*)+\d{4}/g, ' ');
	const rest = unmasked.replace(patterns.paymentWords, ' ');
	return rest !== unmasked && !/\p{L}/u.test(rest);
}

function cleanDescription(raw: string, patterns: ReceiptPatterns): string {
	return raw
		.replace(patterns.format.pattern, '')
		.replace(patterns.payerText, '')
		.replace(ISO_DATE_PATTERN, '')
		.replace(DATE_PATTERN, '')
		.replace(/\s+/g, ' ')
		.trim()
		.replace(patterns.format.danglingMark, '')
		.trimEnd()
		.slice(0, DESCRIPTION_MAX_LENGTH)
		.trimEnd();
}

/** An amount with nothing but the currency around it, as below a label of its own. */
function readBareAmount(line: string, patterns: ReceiptPatterns, labelled: boolean): number | null {
	const rest = cleanDescription(line, patterns).replace(patterns.format.ownAll, '');
	return rest.trim() ? null : readAmount(line, patterns.format, { labelled });
}

interface AmountRow {
	description: string;
	amountCents: number;
	date: string | null;
	payer: string | null;
	isTotal: boolean;
	isSubtotal: boolean;
	/** The total label also names tax or cash, so a plain total beats it. */
	isQualified: boolean;
	/** Nothing but a total label, amount and currency. */
	isBare: boolean;
}

interface Receipt {
	amountCents: number | null;
	merchant: string | null;
	date: string | null;
	lines: ParsedExpense[];
}

/**
 * Reads the text of one receipt: its total, shop and date. `lines` holds every purchase line and
 * the total. Without a total label the largest amount above the tax and change block counts.
 * Only a labelled total leaves the other rows unselected: without one the text may as well be a
 * list of separate expenses.
 */
export function parseReceipt(text: string, now: Date, locale: Locale, currency: string): Receipt {
	const patterns = receiptPatterns(locale, foldText(text), amountFormat(currency, locale));
	const lines = text
		.split(/\r?\n/)
		.map((l) => withOwnCode(l.trim().replaceAll('￥', '¥'), currency))
		.filter((l) => l.length > 0 && l.length <= MAX_OCR_LINE_LENGTH);
	const rows: AmountRow[] = [];
	let merchant: string | null = null;
	// A header with a payment or tax word names the shop only without a better one.
	let ignoredHeader: string | null = null;
	let receiptDate: string | null = null;
	let rowDate: string | null = null;
	let payer: string | null = null;
	let anyAmount = false;
	let endOfPurchases: number | null = null;

	for (let index = 0; index < lines.length; index += 1) {
		const line = (lines[index] ?? '').replace(GLUED_TAX_CLASS, '');
		const folded = foldText(line).replace(SHOP_TYPE, ' ');
		const linePayer = readPayer(line, patterns);
		payer = linePayer ?? payer;
		const lineDate = readDate(line, now, currency);
		receiptDate ??= lineDate;
		rowDate = lineDate ?? rowDate;

		const ignored =
			patterns.ignored.test(folded) ||
			patterns.ownIgnored.test(line.toLowerCase()) ||
			patterns.ignoredAlone.test(folded) ||
			patterns.taxLine.test(folded);
		const isSubtotal = !ignored && patterns.subtotal.test(folded);
		const isTotal = isSubtotal || (!ignored && patterns.total.test(folded));
		// On an item line "2 150,00" may as well be a count and its price, so no grouping there.
		let amountCents = readAmount(line, patterns.format, {
			spacedGroups: isTotal || readBareAmount(line, patterns, false) !== null,
			labelled: isTotal,
		});
		if (amountCents === null && isTotal) {
			amountCents = readBareAmount(lines[index + 1] ?? '', patterns, true);
			if (amountCents !== null) index += 1;
		}
		if (amountCents === null) {
			// A payment word only disqualifies a line with an amount: "Bar Roma" is a shop.
			const isName =
				!isTotal &&
				!linePayer &&
				!lineDate &&
				!isPaymentLine(folded, patterns) &&
				/\p{L}{2}/u.test(line);
			if (isName && !anyAmount) {
				const name = line.slice(0, DESCRIPTION_MAX_LENGTH).trimEnd();
				if (ignored) ignoredHeader ??= name;
				// Below such a header a line with a number is an address: "Bar Roma", "Via Roma 1".
				else if (!ignoredHeader || !/\d/.test(line)) merchant ??= name;
			}
			continue;
		}
		anyAmount = true;
		if (ignored) {
			endOfPurchases ??= rows.length;
			continue;
		}
		rows.push({
			description: cleanDescription(line, patterns),
			amountCents,
			date: rowDate,
			payer,
			isTotal,
			isSubtotal,
			isQualified: patterns.qualifying.test(folded),
			isBare: patterns.bareTotal.test(folded),
		});
	}

	const totals = rows.filter((row) => row.isTotal && !row.isSubtotal);
	// "Total Visa 12,00" repeats a bare "Total 12,00" but beats "Total artículos 2,00".
	const bareTotals = totals.filter((row) => row.isBare);
	const plainTotals = totals.filter((row) => !row.isQualified);
	let candidates =
		bareTotals.length > 0 ? bareTotals : plainTotals.length > 0 ? plainTotals : totals;
	if (candidates.length === 0) candidates = rows.slice(0, endOfPurchases || rows.length);
	let total: AmountRow | null = null;
	for (const row of candidates) {
		// A subtotal may lose to a total under a label no lexicon knows, but it wins a tie.
		const gain = row.amountCents - (total?.amountCents ?? 0);
		if (!total || gain > 0 || (gain === 0 && row.isSubtotal)) total = row;
	}

	const shop = merchant ?? ignoredHeader;
	const fallbackDate = receiptDate ?? now.toISOString();
	const expenses: ParsedExpense[] = [];
	for (const row of rows) {
		const isChosen = row === total;
		// Other total labels repeat a sum, they are no purchase.
		if (row.isTotal && !isChosen) continue;
		const description = (isChosen && row.isTotal && shop) || row.description;
		if (!description) continue;
		// The payer is often printed below the total.
		const paidByName = row.payer ?? (isChosen ? payer : null) ?? UNKNOWN_NAME;
		expenses.push({
			date: row.date ?? fallbackDate,
			description,
			amountCents: row.amountCents,
			currency,
			paidByName,
			splits: [{ memberName: paidByName, amountCents: row.amountCents }],
			warnings: ['ocr_heuristic'],
			...(total?.isTotal && !isChosen ? { unselected: true } : {}),
		});
	}

	return {
		amountCents: total?.amountCents ?? null,
		merchant: shop,
		date: receiptDate,
		lines: expenses,
	};
}

/** A screenshot in the import wizard, read like a receipt. */
export function parseOcrText(
	rawText: string,
	currency: string,
	contextDateIso?: string,
	locale: Locale = DEFAULT_LOCALE,
): { expenses: ParsedExpense[]; rawText: string } {
	const contextDate = new Date(contextDateIso ?? Date.now());
	const now = Number.isNaN(contextDate.getTime()) ? new Date() : contextDate;
	return { expenses: parseReceipt(rawText, now, locale, currency).lines, rawText };
}
