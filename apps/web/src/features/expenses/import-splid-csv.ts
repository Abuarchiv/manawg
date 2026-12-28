import { isSupportedCurrency } from '@/core/validators/currencies';
import { DEFAULT_LOCALE, type Locale } from '@/shared/i18n/locale';
import { DESCRIPTION_MAX_LENGTH } from './expense-constants';
import { parseAmountToCents, rowCurrency } from './import-amounts';
import { MAX_IMPORT_ROWS } from './import-body';
import {
	detectDayFirst,
	distributeRemainder,
	findColumnIndex,
	parseExportDate,
	readCsvTable,
	rejectUnknownCurrencyRow,
} from './import-csv-helpers';
import type { ParsedExpense, ParsedSplit, RejectedRow } from './import-types';

const PARTICIPANT_HEADERS = ['teilnehmer', 'participants', 'participantes', 'für']; // i18n-ignore import parser column names

function readColumns(header: readonly string[]) {
	const columns = {
		date: findColumnIndex(header, ['datum', 'date', 'fecha']),
		description: findColumnIndex(header, [
			'beschreibung',
			'titel',
			'description',
			'descripcion',
			'titulo',
		]),
		amount: findColumnIndex(header, ['betrag', 'kosten', 'amount', 'importe', 'coste', 'costo']),
		paidBy: findColumnIndex(header, [
			'bezahlt von',
			'zahler',
			'payer',
			'paid by',
			'pagado por',
			'pagador',
		]),
		participants: findColumnIndex(header, PARTICIPANT_HEADERS),
		currency: findColumnIndex(header, ['währung', 'wahrung', 'currency', 'moneda']), // i18n-ignore import parser column names
	};
	const required = [columns.date, columns.description, columns.amount, columns.paidBy];
	return required.includes(-1) ? null : columns;
}

export function parseSplidCsv(
	csv: string,
	flatCurrency: string,
	rejected?: RejectedRow[],
	locale: Locale = DEFAULT_LOCALE,
): ParsedExpense[] {
	const table = readCsvTable(csv, (fields) => readColumns(fields) !== null);
	if (!table) return [];
	const columns = readColumns(table.header);
	if (!columns) return [];
	const { rows } = table;
	// German exports of an undecided file read month first, as `parseDateIso` does.
	const dayFirst = detectDayFirst(
		rows.map((row) => row.fields[columns.date] ?? ''),
		locale !== 'de',
	);

	const out: ParsedExpense[] = [];
	for (const row of rows) {
		// The routes answer too_many_rows past the limit, so parsing further is wasted work.
		if (out.length > MAX_IMPORT_ROWS || (rejected?.length ?? 0) > MAX_IMPORT_ROWS) break;
		const { fields, lineNumber: line } = row;
		const warnings: string[] = [];
		const descRaw = (fields[columns.description] ?? '')
			.trim()
			.slice(0, DESCRIPTION_MAX_LENGTH)
			.trimEnd();
		if (!descRaw) continue;
		const date = parseExportDate(fields[columns.date] ?? '', dayFirst);
		if (!date) {
			rejected?.push({ line, reason: 'date_invalid', description: descRaw });
			continue;
		}
		const currency = rowCurrency(
			columns.currency === -1 ? '' : (fields[columns.currency] ?? ''),
			flatCurrency,
		);
		if (!isSupportedCurrency(currency)) {
			rejectUnknownCurrencyRow(rejected, line, currency, descRaw);
			continue;
		}
		const totalCents = parseAmountToCents(fields[columns.amount] ?? '', currency);
		if (totalCents === null || totalCents <= 0) {
			rejected?.push({ line, reason: 'amount_invalid', description: descRaw });
			continue;
		}
		const paidByName = (fields[columns.paidBy] ?? '').trim();
		if (!paidByName) {
			rejected?.push({ line, reason: 'payer_missing', description: descRaw });
			continue;
		}
		const participantsRaw =
			columns.participants === -1 ? paidByName : (fields[columns.participants] ?? '').trim();
		const participants = participantsRaw
			.split(/[,;|]/)
			.map((s) => s.trim())
			.filter(Boolean);
		const finalParticipants = participants.length === 0 ? [paidByName] : participants;
		const baseShare = Math.floor(totalCents / finalParticipants.length);
		const rawShares = finalParticipants.map(() => baseShare);
		const shares = distributeRemainder(totalCents, rawShares);
		const splits: ParsedSplit[] = finalParticipants.map((name, idx) => ({
			memberName: name,
			amountCents: shares[idx] ?? baseShare,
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
