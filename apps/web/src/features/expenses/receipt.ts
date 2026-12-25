import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { AMOUNT_MAX_CENTS, DESCRIPTION_MAX_LENGTH } from '@/features/expenses/expense-constants';
import { lexiconOrder } from '@/shared/i18n/lexicon';
import { foldText, wordPattern } from '@/shared/i18n/lexicon/fold';
import type { Lexicon } from '@/shared/i18n/lexicon/types';
import { DEFAULT_LOCALE, type Locale } from '@/shared/i18n/locale';
import { parseDayMonthYear } from './import-csv-helpers';
import type { ParsedExpense } from './import-parsers';
import { UNKNOWN_NAME } from './import-types';

// The first alternative is a space between thousands groups, as in "1 234,50".
const AMOUNT_PATTERN =
	/(?<![\p{L}\d.,/+−$£¥-])(?<!\d[\u00A0\u202F'’])([1-9]\d{0,2}(?:[ \u00A0\u202F]\d{3})+[.,]\d{2}|\d+(?:[.,]\d+)*)(?:\s*(?:€|EUR|TL|₺))?(?![\p{L}\d.,/+−$£¥%\u00A0\u202F'’-]|\s*(?:USD|CHF|GBP)\b|\s*[$£¥%])/giu;
// Receipt lines are short; longer lines are noise and would make the boundary regexes expensive.
const MAX_OCR_LINE_LENGTH = 1000;
const BOUNDARY_LOOKBEHIND = 40;
const DATE_PATTERN = /(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/;
const ISO_DATE_PATTERN = /(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/;
// A tax class letter printed onto the price: "4,99C".
const GLUED_TAX_CLASS = /(?<=\d[.,]\d{2})[A-G](?![\p{L}\d])/gu;
const DAY_MS = 86_400_000;
// A shop type that holds a payment word, in folded text.
const SHOP_TYPE = /(?<!\p{L})cash ?(?:&|\+|and|e) ?carry(?!\p{L})/gu;

function parseOcrAmount(raw: string): number | null {
	const joined = raw.replace(/\s/g, '');
	let normalized = joined;
	if (/^[1-9]\d{0,2}(?:\.\d{3})+,\d{2}$/.test(joined)) {
		normalized = joined.replace(/\./g, '').replace(',', '.');
	} else if (/^[1-9]\d{0,2}(?:,\d{3})+\.\d{2}$/.test(joined)) {
		normalized = joined.replace(/,/g, '');
	} else if (!/^\d+[.,]\d{2}$/.test(joined)) {
		return null;
	}
	const amountEuros = parseEuroAmount(normalized);
	if (amountEuros === null) return null;
	const amountCents = eurosToCents(amountEuros);
	return Number.isSafeInteger(amountCents) && amountCents <= AMOUNT_MAX_CENTS ? amountCents : null;
}

/**
 * The date written in a line. A day-month-year token also reads version numbers and best-before
 * dates, so it must lie within the past year; ISO dates are unambiguous and always count.
 */
function readDate(line: string, now: Date): string | null {
	const iso = line.match(ISO_DATE_PATTERN);
	if (iso) {
		const [, year = '', month = '', day = ''] = iso;
		return parseDayMonthYear(day, month, year);
	}
	const [, day = '', month = '', year = ''] = line.match(DATE_PATTERN) ?? [];
	const date = year ? parseDayMonthYear(day, month, year) : null;
	if (!date) return null;
	const age = Math.floor(now.getTime() / DAY_MS) - Math.floor(Date.parse(date) / DAY_MS);
	// East of Greenwich the local date may already be tomorrow in UTC.
	return age >= -1 && age <= 366 ? date : null;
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

function receiptPatterns(locale: Locale, foldedText: string) {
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
	const currencies = lexiconOrder(locale).flatMap((lexicon) => lexicon.money.currencyWords);
	const currency = wordPattern(currencies.map((word) => foldText(word)));
	// Polish "do ust" is "for the lips".
	const taxes = lexiconOrder(locale).flatMap((lexicon) => lexicon.receipts.taxLabels ?? []);
	const tax = `(?<!do )${wordPattern(taxes.map((word) => foldText(word)))}`;
	const [own] = lexiconOrder(locale);
	const qualifying = [...words('ignore'), ...atHome, ...taxes];
	return {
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
		.replace(AMOUNT_PATTERN, '')
		.replace(patterns.payerText, '')
		.replace(ISO_DATE_PATTERN, '')
		.replace(DATE_PATTERN, '')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, DESCRIPTION_MAX_LENGTH)
		.trimEnd();
}

function hasWholeAmountBoundary(line: string, match: RegExpMatchArray): boolean {
	const start = match.index ?? 0;
	const before = line.slice(Math.max(0, start - BOUNDARY_LOOKBEHIND), start);
	const after = line.slice(start + match[0].length);
	const precedingNumber = before.match(
		/(?:^|[^\p{L}\d.,])(\d+(?:[.,]\d+)*)(?:[\s\u00A0\u202F'’]+)$/u,
	)?.[1];
	if (
		precedingNumber &&
		parseOcrAmount(precedingNumber) === null &&
		!DATE_PATTERN.test(precedingNumber)
	) {
		return false;
	}
	if (/[+\-−]\s*$/u.test(before) || /^\s*[+\-−]/u.test(after)) return false;
	if (/(?:^|\s)(?:USD|CHF|GBP)\s*$/i.test(before)) return false;
	return true;
}

function readAmount(line: string, spacedGroups = true): number | null {
	// Trailing dates, times and counts ("12.05.2026", "18:30", "Tisch 4") are not amounts; the
	// last token that reads as money wins.
	const amountCents = Array.from(line.matchAll(AMOUNT_PATTERN))
		.filter((match) => hasWholeAmountBoundary(line, match))
		.filter((match) => spacedGroups || !/\s/.test(match[1] ?? ''))
		.reduceRight<number | null>((found, m) => found ?? parseOcrAmount(m[1] ?? ''), null);
	return amountCents !== null && amountCents > 0 ? amountCents : null;
}

/** An amount with nothing but the currency around it, as below a label of its own. */
function readBareAmount(line: string, patterns: ReceiptPatterns): number | null {
	const rest = cleanDescription(line, patterns).replace(/€|EUR|TL|₺/gi, '');
	return rest.trim() ? null : readAmount(line);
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
export function parseReceipt(text: string, now: Date, locale: Locale): Receipt {
	const patterns = receiptPatterns(locale, foldText(text));
	const lines = text
		.split(/\r?\n/)
		.map((l) => l.trim())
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
		const lineDate = readDate(line, now);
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
		let amountCents = readAmount(line, isTotal || readBareAmount(line, patterns) !== null);
		if (amountCents === null && isTotal) {
			amountCents = readBareAmount(lines[index + 1] ?? '', patterns);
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
			currency: 'EUR',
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
	contextDateIso?: string,
	locale: Locale = DEFAULT_LOCALE,
): { expenses: ParsedExpense[]; rawText: string } {
	const contextDate = new Date(contextDateIso ?? Date.now());
	const now = Number.isNaN(contextDate.getTime()) ? new Date() : contextDate;
	return { expenses: parseReceipt(rawText, now, locale).lines, rawText };
}
