import { normalizeCurrency } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import { DEFAULT_TIME_ZONE } from '@/core/validators/time-zone';
import { decimalSeparator } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

export type ExportRow = Record<string, unknown>;

interface WgExportInput {
	wg: { name: string; shareCode: string };
	members: ExportRow[];
	expenses: ExportRow[];
	expensePayments: ExportRow[];
	recurringExpenses: ExportRow[];
	shoppingItems: ExportRow[];
	chores: ExportRow[];
	choreCompletions: ExportRow[];
	inventory: ExportRow[];
	absences: ExportRow[];
	announcements: ExportRow[];
	announcementComments: ExportRow[];
	events: ExportRow[];
	chatMessages: ExportRow[];
	auditEvents: ExportRow[];
}

export interface WgExport {
	wg: { name: string; shareCode: string };
	exportedAt: string;
	sections: {
		members: ExportRow[];
		expenses: ExportRow[];
		expensePayments: ExportRow[];
		recurringExpenses: ExportRow[];
		shoppingItems: ExportRow[];
		chores: ExportRow[];
		choreCompletions: ExportRow[];
		inventory: ExportRow[];
		absences: ExportRow[];
		announcements: ExportRow[];
		announcementComments: ExportRow[];
		events: ExportRow[];
		chatMessages: ExportRow[];
		auditEvents: ExportRow[];
	};
}

export type ExportSectionKey = keyof WgExport['sections'];

/** Labels live in the catalog (`settings.data.sections.<key>`), so the reader's locale picks them. */
export interface ExportSectionSummary {
	key: ExportSectionKey;
	count: number;
}

const SECTION_HEADERS: Record<ExportSectionKey, string[]> = {
	members: ['id', 'name', 'role', 'createdAt', 'deactivatedAt'],
	expenses: [
		'id',
		'description',
		'category',
		'amountCents',
		'currency',
		'paidBy',
		'paidByMemberId',
		'imageUrl',
		'occurredAt',
		'splits',
	],
	expensePayments: [
		'id',
		'fromName',
		'toName',
		'fromMemberId',
		'toMemberId',
		'amountCents',
		'currency',
		'completedAt',
	],
	recurringExpenses: [
		'id',
		'description',
		'category',
		'amountCents',
		'currency',
		'paidBy',
		'intervalMonths',
		'nextDueAt',
		'lastCreatedAt',
		'pausedAt',
		'createdAt',
		'splits',
	],
	shoppingItems: [
		'id',
		'name',
		'quantity',
		'status',
		'addedBy',
		'boughtBy',
		'boughtAt',
		'createdAt',
	],
	// intervalDays counts months when recurrenceType is 'months'.
	chores: [
		'id',
		'title',
		'assignedName',
		'nextDueAt',
		'intervalDays',
		'recurrenceType',
		'scheduleMode',
		'effort',
		'notes',
	],
	choreCompletions: ['id', 'choreId', 'choreTitle', 'completedByName', 'completedAt'],
	inventory: [
		'id',
		'name',
		'quantity',
		'unit',
		'threshold',
		'category',
		'lastDecrementedAt',
		'createdAt',
	],
	absences: ['id', 'memberName', 'startDate', 'endDate', 'reason', 'createdAt'],
	announcements: [
		'id',
		'content',
		'kind',
		'status',
		'authorName',
		'imageUrl',
		'pinnedAt',
		'resolvedAt',
		'resolvedByName',
		'createdAt',
	],
	announcementComments: ['id', 'announcementId', 'authorName', 'content', 'createdAt'],
	events: [
		'id',
		'title',
		'description',
		'startsAt',
		'endsAt',
		'allDay',
		'location',
		'recurrence',
		'createdByName',
		'createdAt',
	],
	chatMessages: [
		'id',
		'createdAt',
		'senderName',
		'kind',
		'body',
		'imageUrl',
		'editedAt',
		'deletedAt',
		'replyToMessageId',
	],
	auditEvents: ['id', 'eventType', 'entityType', 'memberName', 'summary', 'createdAt'],
};

export const EXPORT_SECTION_KEYS = Object.keys(SECTION_HEADERS) as readonly ExportSectionKey[];

export function isExportSectionKey(value: string | null): value is ExportSectionKey {
	return EXPORT_SECTION_KEYS.includes(value as ExportSectionKey);
}

export function buildWgExport(input: WgExportInput, now = Date.now()): WgExport {
	return {
		wg: input.wg,
		exportedAt: new Date(now).toISOString(),
		sections: {
			members: input.members,
			expenses: input.expenses,
			expensePayments: input.expensePayments,
			recurringExpenses: input.recurringExpenses,
			shoppingItems: input.shoppingItems,
			chores: input.chores,
			choreCompletions: input.choreCompletions,
			inventory: input.inventory,
			absences: input.absences,
			announcements: input.announcements,
			announcementComments: input.announcementComments,
			events: input.events,
			chatMessages: input.chatMessages,
			auditEvents: input.auditEvents,
		},
	};
}

function formatCsvValue(value: unknown): string {
	if (value === null || value === undefined) return '';
	if (value instanceof Date) return value.toISOString();
	if (typeof value === 'object') {
		try {
			return JSON.stringify(value);
		} catch {
			return String(value);
		}
	}
	return String(value);
}

function neutralizeCsvFormula(text: string): string {
	return /^[\s]*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

/** Excel reads `;` between cells where the comma is the decimal mark, and `,` otherwise. */
interface CsvFormat {
	separator: string;
	decimalMark: string;
	/** An instant as date and time in the flat's zone. */
	minutes: (iso: string) => string;
}

function csvFormat(locale: Locale, timeZone: string): CsvFormat {
	const decimalMark = decimalSeparator(locale);
	return {
		separator: decimalMark === ',' ? ';' : ',',
		decimalMark,
		minutes: minutesFormat(timeZone),
	};
}

function escapeCsv(value: unknown, { separator }: CsvFormat): string {
	const raw = formatCsvValue(value);
	const text = neutralizeCsvFormula(raw);
	if (raw === text && !/["\n\r]/.test(text) && !text.includes(separator)) return text;
	return `"${text.replace(/"/g, '""')}"`;
}

const CENTS_SUFFIX = /Cents$/;
const TIMESTAMP_HEADER = /(At|Date)$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** "2026-03-30 00:00" by the flat's clock; UTC strings put its midnight on another day. */
function minutesFormat(timeZone: string): (iso: string) => string {
	const format = new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
	});
	return (iso) => format.format(new Date(iso)).replace(', ', ' ');
}

/**
 * Smallest units become a plain decimal amount with the currency's decimals ("12,34", "1200" yen,
 * "1,250" dinar), the form Excel reads as a number.
 */
function formatAmount(value: unknown, currency: unknown, format: CsvFormat): string {
	if (typeof value !== 'number' || !Number.isFinite(value)) return escapeCsv(value, format);
	const digits = currencyDigits(normalizeCurrency(currency as string | undefined));
	const units = String(Math.abs(Math.round(value))).padStart(digits + 1, '0');
	const whole = units.slice(0, units.length - digits);
	const fraction = digits ? `${format.decimalMark}${units.slice(-digits)}` : '';
	return `${value < 0 ? '-' : ''}${whole}${fraction}`;
}

/** Splits as "Name: 12,34; Name2: 5,00" instead of a JSON blob. */
function formatSplitsCell(splits: unknown[], currency: unknown, format: CsvFormat): string {
	return splits
		.map((split) => {
			const { debtor, amountCents } = (split ?? {}) as Record<string, unknown>;
			return `${String(debtor ?? '')}: ${formatAmount(amountCents, currency, format)}`;
		})
		.join('; ');
}

function csvCell(header: string, value: unknown, row: ExportRow, format: CsvFormat): string {
	if (CENTS_SUFFIX.test(header)) return formatAmount(value, row.currency, format);
	if (header === 'splits' && Array.isArray(value)) {
		return escapeCsv(formatSplitsCell(value, row.currency, format), format);
	}
	if (TIMESTAMP_HEADER.test(header) && typeof value === 'string' && ISO_INSTANT.test(value)) {
		// All-day events are stored as UTC midnight: show the date only, not a clock time.
		const allDayDate = row.allDay === true && (header === 'startsAt' || header === 'endsAt');
		return allDayDate ? value.slice(0, 10) : format.minutes(value);
	}
	if (typeof value === 'number' && Number.isFinite(value) && !Number.isInteger(value)) {
		return escapeCsv(String(value).replace('.', format.decimalMark), format);
	}
	return escapeCsv(value, format);
}

/**
 * The CSV follows the reader's spreadsheet conventions: `;` with a decimal comma (German,
 * Spanish), `,` with a decimal point (English). Both start with a UTF-8 BOM so umlauts survive;
 * `*Cents` columns are written as `*` amounts, timestamps in the flat's time and splits as
 * readable text.
 */
export function toCsv(
	rows: ExportRow[],
	fallbackHeaders: string[] = [],
	locale: Locale = 'de',
	timeZone: string = DEFAULT_TIME_ZONE,
): string {
	const headers = fallbackHeaders.length > 0 ? fallbackHeaders : Object.keys(rows[0] ?? {});
	if (headers.length === 0) return '';
	const format = csvFormat(locale, timeZone);
	const lines = [headers.map((header) => header.replace(CENTS_SUFFIX, '')).join(format.separator)];
	for (const row of rows) {
		lines.push(
			headers.map((header) => csvCell(header, row[header], row, format)).join(format.separator),
		);
	}
	return `\uFEFF${lines.join('\n')}`;
}

export function getExportSectionHeaders(section: ExportSectionKey): string[] {
	return SECTION_HEADERS[section];
}

export type ExportSectionCounts = Record<ExportSectionKey, number>;

/** Summary from `GET /export?summary=counts`, without downloading every row. */
export function buildExportSummaryFromCounts(counts: ExportSectionCounts): ExportSectionSummary[] {
	return EXPORT_SECTION_KEYS.map((key) => ({ key, count: counts[key] ?? 0 }));
}

export function buildEmptyExportSummary(): ExportSectionSummary[] {
	return EXPORT_SECTION_KEYS.map((key) => ({ key, count: 0 }));
}

export function getExportSectionRows(data: WgExport, section: ExportSectionKey): ExportRow[] {
	return data.sections[section];
}

export function parseRecurringSplitsForExport(
	splitsJson: string,
	memberById: Map<string, string>,
): Array<{ debtor: string; amountCents: number }> {
	try {
		const parsed = JSON.parse(splitsJson) as unknown;
		if (!Array.isArray(parsed)) return [];
		return parsed.flatMap((split) => {
			if (!split || typeof split !== 'object' || Array.isArray(split)) return [];
			const candidate = split as Record<string, unknown>;
			if (
				typeof candidate.debtorMemberId !== 'string' ||
				typeof candidate.amountCents !== 'number'
			) {
				return [];
			}
			return [
				{
					debtor: memberById.get(candidate.debtorMemberId) ?? candidate.debtorMemberId,
					amountCents: candidate.amountCents,
				},
			];
		});
	} catch {
		return [];
	}
}

export function formatExpenseSplitsForExport(
	splits: Array<{
		debtorMemberId: string;
		amountCents: number;
		settledAt: Date | string | null;
	}>,
	memberById: Map<string, string>,
): Array<{
	debtorMemberId: string;
	debtor: string;
	amountCents: number;
	settledAt: string | null;
}> {
	return splits.map((split) => ({
		debtorMemberId: split.debtorMemberId,
		debtor: memberById.get(split.debtorMemberId) ?? split.debtorMemberId,
		amountCents: split.amountCents,
		settledAt: split.settledAt instanceof Date ? split.settledAt.toISOString() : split.settledAt,
	}));
}
