import { currencyDigits, isSupportedCurrency } from '@/core/validators/currencies';
import { DEFAULT_LOCALE, type Locale } from '@/shared/i18n/locale';
import { DESCRIPTION_MAX_LENGTH } from './expense-constants';
import { parseAmountToCents, parseShareUnits, rowCurrency } from './import-amounts';
import { MAX_IMPORT_COLUMNS, MAX_IMPORT_ROWS } from './import-body';
import {
	type CsvRow,
	detectDayFirst,
	detectDelimiter,
	distributeRemainder,
	findColumnIndex,
	lowerKey,
	parseCsv,
	parseExportDate,
	rejectUnknownCurrencyRow,
	splitProportionally,
	stripBom,
} from './import-csv-helpers';
import type { ParsedExpense, ParsedSplit, RejectedRow } from './import-types';

const CUSTOM_SPLIT_MAX_DRIFT_CENTS = 2;

const SPLITWISE_KNOWN_COLS = new Set([
	'date',
	'datum',
	'fecha',
	'description',
	'beschreibung',
	'descripcion',
	'notes',
	'notizen',
	'notas',
	'details',
	'detalles',
	'repayments',
	'category',
	'kategorie',
	'categoria',
	'cost',
	'kosten',
	'coste',
	'costo',
	'amount',
	'betrag',
	'importe',
	'currency',
	'wahrung',
	'moneda',
	'created date',
	'created by',
	'last changed',
	'last modified by',
]);

// Splitwise writes Date, Description, Category, Cost, Currency and then one column per person, in
// this order in every language. That reads an export whose column names are not listed above.
const LAYOUT = { date: 0, description: 1, category: 2, cost: 3, currency: 4, members: 5 };

/** Whether most rows with a cost have a date, a currency code and net balances adding up to zero. */
function hasSplitwiseLayout(
	header: readonly string[],
	rows: readonly CsvRow[],
	dayFirst: boolean,
	flatCurrency: string,
): boolean {
	if (header.length <= LAYOUT.members) return false;
	const priced = rows.filter((row) => (row.fields[LAYOUT.cost] ?? '').trim() !== '');
	const fitting = priced.filter(({ fields }) => {
		const currency = rowCurrency(fields[LAYOUT.currency] ?? '', flatCurrency);
		const nets = fields.slice(LAYOUT.members).map((value) => parseShareUnits(value, currency) ?? 0);
		return (
			parseExportDate(fields[LAYOUT.date] ?? '', dayFirst) !== null &&
			parseAmountToCents(fields[LAYOUT.cost] ?? '', currency) !== null &&
			/^[A-Z]{3}$/.test((fields[LAYOUT.currency] ?? '').trim()) &&
			nets.some((net) => net !== 0) &&
			Math.abs(nets.reduce((acc, net) => acc + net, 0)) <= nets.length
		);
	});
	return fitting.length * 2 > priced.length;
}

export function parseSplitwiseCsv(
	csv: string,
	flatCurrency: string,
	rejected?: RejectedRow[],
	locale: Locale = DEFAULT_LOCALE,
): ParsedExpense[] {
	const firstNewline = csv.indexOf('\n');
	const headerLine = firstNewline === -1 ? csv : csv.slice(0, firstNewline);
	const delimiter = detectDelimiter(stripBom(headerLine));
	const rows = parseCsv(csv, delimiter);
	if (rows.length < 2) return [];
	const header = rows[0]?.fields ?? [];
	if (header.length > MAX_IMPORT_COLUMNS) return [];
	let idxDate = findColumnIndex(header, ['date', 'datum', 'fecha']);
	let idxDesc = findColumnIndex(header, ['description', 'beschreibung', 'descripcion']);
	let idxCost = findColumnIndex(header, [
		'cost',
		'kosten',
		'coste',
		'costo',
		'amount',
		'betrag',
		'importe',
	]);
	let idxCurrency = findColumnIndex(header, ['currency', 'währung', 'wahrung', 'moneda']); // i18n-ignore import parser column names
	let idxCategory = findColumnIndex(header, ['category', 'kategorie', 'categoria']);
	// German exports of an undecided file read month first, as `parseDateIso` does.
	const dayFirstIn = (column: number) =>
		detectDayFirst(
			rows.slice(1).map((row) => row.fields[column] ?? ''),
			locale !== 'de',
		);
	// A missing currency name counts too: a foreign-currency column must not pass as the flat's.
	const byLayout =
		[idxDate, idxDesc, idxCost, idxCurrency].includes(-1) &&
		hasSplitwiseLayout(header, rows.slice(1), dayFirstIn(LAYOUT.date), flatCurrency);
	if (byLayout) {
		({
			date: idxDate,
			description: idxDesc,
			category: idxCategory,
			cost: idxCost,
			currency: idxCurrency,
		} = LAYOUT);
	}
	if (idxDate === -1 || idxDesc === -1 || idxCost === -1) return [];
	const dayFirst = dayFirstIn(idxDate);
	const currencyIn = (fields: readonly string[]) =>
		rowCurrency(idxCurrency === -1 ? '' : (fields[idxCurrency] ?? ''), flatCurrency);

	const memberColumns: { index: number; name: string }[] = [];
	const ignoredColumns: string[] = [];
	for (let i = byLayout ? LAYOUT.members : 0; i < header.length; i += 1) {
		const raw = (header[i] ?? '').trim();
		const key = lowerKey(raw);
		if (!key) continue;
		if (!byLayout && (SPLITWISE_KNOWN_COLS.has(key) || key.startsWith('wahrung'))) continue;
		const hasAmount = rows.slice(1).some((row) => {
			const value = (row.fields[i] ?? '').trim();
			return value !== '' && parseShareUnits(value, currencyIn(row.fields)) !== null;
		});
		if (!hasAmount) {
			ignoredColumns.push(raw);
			continue;
		}
		memberColumns.push({ index: i, name: raw });
	}

	const ignoredWarning =
		ignoredColumns.length > 0 ? `unknown_columns_ignored:${ignoredColumns.join('|')}` : null;
	const out: ParsedExpense[] = [];
	for (let r = 1; r < rows.length; r += 1) {
		// The routes answer too_many_rows past the limit, so parsing further is wasted work.
		if (out.length > MAX_IMPORT_ROWS || (rejected?.length ?? 0) > MAX_IMPORT_ROWS) break;
		const fields = rows[r]?.fields ?? [];
		const line = rows[r]?.lineNumber ?? r + 1;
		const warnings: string[] = [];
		if (ignoredWarning) warnings.push(ignoredWarning);
		// Splitwise exports settle-ups as rows in the Payment category; they repay a debt.
		if (
			idxCategory !== -1 &&
			/^(payment|zahlung|pago)$/i.test((fields[idxCategory] ?? '').trim())
		) {
			warnings.push('payment_row');
		}
		const descRaw = (fields[idxDesc] ?? '').trim().slice(0, DESCRIPTION_MAX_LENGTH).trimEnd();
		if (!descRaw || /^(total balance|gesamtsaldo|saldo total)$/i.test(descRaw)) continue;
		// The balance footer, whose label is only known in some languages.
		if (byLayout && !(fields[idxCategory] ?? '').trim() && !(fields[idxCost] ?? '').trim()) {
			continue;
		}
		const date = parseExportDate(fields[idxDate] ?? '', dayFirst);
		if (!date) {
			rejected?.push({ line, reason: 'date_invalid', description: descRaw });
			continue;
		}
		const currency = currencyIn(fields);
		if (!isSupportedCurrency(currency)) {
			rejectUnknownCurrencyRow(rejected, line, currency, descRaw);
			continue;
		}
		const totalCents = parseAmountToCents(fields[idxCost] ?? '', currency);
		if (totalCents === null || totalCents <= 0) {
			rejected?.push({ line, reason: 'amount_invalid', description: descRaw });
			continue;
		}

		let paidByName = '';
		let paidByColIndex = -1;
		let paidByValue = Number.NEGATIVE_INFINITY;
		let positiveColumns = 0;
		for (const col of memberColumns) {
			const raw = (fields[col.index] ?? '').trim();
			if (!raw) continue;
			const signedCents = parseShareUnits(raw, currency);
			if (signedCents === null) continue;
			if (signedCents > 0) positiveColumns += 1;
			if (signedCents > paidByValue) {
				paidByValue = signedCents;
				paidByName = col.name;
				paidByColIndex = col.index;
			}
		}
		// A positive net means that person paid more than their share. An expense here has one
		// payer, so a row with several cannot be imported without moving money between them.
		if (positiveColumns > 1) {
			rejected?.push({ line, reason: 'multiple_payers', description: descRaw });
			continue;
		}
		if (!paidByName && memberColumns[0]) {
			paidByName = memberColumns[0].name;
			paidByColIndex = memberColumns[0].index;
		}

		// Splitwise's per-person columns hold each person's NET balance on the
		// row, not their share: a debtor's column is `-share` (matches
		// Math.abs below), but the payer's column is `paid - ownShare`, so
		// their share has to be recovered as `total - net`; using the raw
		// abs value for the payer too under-detects real custom splits as
		// "drift" and silently discards them (see customSplits below).
		const parsedMemberAmounts = memberColumns
			.map((col) => {
				const raw = (fields[col.index] ?? '').trim();
				const signedCents = raw ? parseShareUnits(raw, currency) : null;
				if (signedCents === null || signedCents === 0) return null;
				const amountCents =
					col.index === paidByColIndex ? totalCents - signedCents : Math.abs(signedCents);
				return amountCents <= 0 ? null : { memberName: col.name, amountCents };
			})
			.filter((amount): amount is ParsedSplit => Boolean(amount));
		const customTotal = parsedMemberAmounts.reduce((acc, amount) => acc + amount.amountCents, 0);
		const drift = totalCents - customTotal;
		// Fractions of a yen or forint: whole units are handed out by the largest remainders.
		const fine = parsedMemberAmounts.some((split) => !Number.isInteger(split.amountCents));
		let customSplits: ParsedSplit[] | null = null;
		if (parsedMemberAmounts.length > 0) {
			if (fine && Math.abs(drift) <= parsedMemberAmounts.length) {
				customSplits = splitProportionally(
					totalCents,
					parsedMemberAmounts.map(({ memberName, amountCents }) => ({
						memberName,
						weight: amountCents / 10 ** currencyDigits(currency),
					})),
					currency,
				).splits;
				warnings.push('custom_splits_drift_adjusted');
			} else if (fine) {
				warnings.push('custom_splits_discarded');
			} else if (drift === 0) {
				customSplits = parsedMemberAmounts;
			} else if (Math.abs(drift) <= CUSTOM_SPLIT_MAX_DRIFT_CENTS) {
				let maxIdx = 0;
				for (let i = 1; i < parsedMemberAmounts.length; i += 1) {
					if (
						(parsedMemberAmounts[i]?.amountCents ?? 0) >
						(parsedMemberAmounts[maxIdx]?.amountCents ?? 0)
					) {
						maxIdx = i;
					}
				}
				customSplits = parsedMemberAmounts.map((split, idx) =>
					idx === maxIdx ? { ...split, amountCents: split.amountCents + drift } : split,
				);
				warnings.push('custom_splits_drift_adjusted');
			} else {
				warnings.push('custom_splits_discarded');
			}
		}
		if (customSplits) {
			out.push({
				date,
				description: descRaw,
				amountCents: totalCents,
				currency,
				paidByName,
				splits: customSplits,
				warnings,
			});
			continue;
		}

		const participants = memberColumns.filter((col) => {
			const raw = (fields[col.index] ?? '').trim();
			if (!raw) return false;
			const cents = parseShareUnits(raw, currency);
			return cents !== null && cents !== 0;
		});
		if (participants.length === 0) {
			rejected?.push({ line, reason: 'no_participants', description: descRaw });
			continue;
		}
		const baseShare = Math.floor(totalCents / participants.length);
		const rawShares = participants.map(() => baseShare);
		const finalShares = distributeRemainder(totalCents, rawShares);
		const splits: ParsedSplit[] = participants.map((col, idx) => ({
			memberName: col.name,
			amountCents: finalShares[idx] ?? baseShare,
		}));

		out.push({
			date,
			description: descRaw,
			amountCents: totalCents,
			currency,
			paidByName,
			splits,
			warnings,
		});
	}
	return out;
}
