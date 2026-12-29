import 'server-only';
import { serverT } from '@/core/i18n/server-t';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { dayMonthOptions, type Locale } from '@/shared/i18n/locale';
import { currencyTitle, monthTitle } from '../components/statement/statement-month';
import { isEmptyMonth, type MonthlyStatement, type StatementPart } from '../monthly-statement';
import {
	centred,
	type DocumentT,
	FACE,
	FACE_GAP,
	FACE_PT,
	line,
	money,
	SECTION,
	SMALL,
} from './statement-pdf-layout';
import {
	CONTENT_WIDTH,
	CUT,
	createSheet,
	divider,
	drawFace,
	drawMark,
	drawPageNumbers,
	ensure,
	fit,
	heading,
	INK,
	MARGIN,
	MUTED,
	markHeight,
	measure,
	OWES,
	PX,
	rule,
	SETTLED,
	type Sheet,
	shrink,
	text,
	textAt,
} from './statement-pdf-sheet';
import {
	drawCategories,
	drawFooter,
	drawItems,
	drawMembers,
	drawTransfers,
} from './statement-pdf-tables';

export interface StatementPdfInput {
	statement: MonthlyStatement;
	wgName: string;
	shareCode: string;
	locale: Locale;
	/** Whom the document is made for; their share is the third figure. */
	viewerId: string;
	viewerName: string;
}

export function statementPdfFilename(monthKey: string, locale: Locale): string {
	return serverT(locale, 'statement')('document.pdfFilename', { month: monthKey });
}

function periodRange(monthKey: string, locale: Locale): { start: string; end: string } {
	const [year = 0, month = 1] = monthKey.split('-').map(Number);
	const zone = { timeZone: 'UTC' } as const;
	return {
		start: dateTimeFormat(locale, { ...dayMonthOptions(locale), ...zone }).format(
			new Date(Date.UTC(year, month - 1, 1)),
		),
		end: dateTimeFormat(locale, { ...dayMonthOptions(locale, true), ...zone }).format(
			new Date(Date.UTC(year, month, 0)),
		),
	};
}

function drawHeader(sheet: Sheet, input: StatementPdfInput, t: DocumentT): void {
	const { statement, wgName, shareCode, locale, viewerName } = input;
	const { monthKey } = statement;
	const number = `MWG-${monthKey.slice(2, 4)}${monthKey.slice(5, 7)}-${shareCode.slice(0, 3).toUpperCase()}`;
	const right = MARGIN + CONTENT_WIDTH;
	const top = sheet.y;
	const markWidth = 28 * PX;
	drawMark(sheet, MARGIN, markWidth);
	const wordmark = 18 * PX;
	textAt(
		sheet,
		'ManaWG',
		MARGIN + markWidth + 8 * PX,
		centred(top - markHeight(markWidth) / 2, 0, wordmark),
		{ size: wordmark, ...CUT },
	);
	const meta: Array<[string, string]> = [
		[t('document.statementNumber'), number],
		[t('document.period'), t('document.periodRange', periodRange(monthKey, locale))],
	];
	const labels = [...meta.map(([label]) => label), t('document.preparedFor')];
	const viewer = fit(sheet, viewerName, 130, SMALL);
	const valueWidth = Math.max(
		FACE_PT + FACE_GAP + measure(sheet, viewer, SMALL),
		...meta.map(([, value]) => measure(sheet, value, SMALL)),
	);
	const labelAt =
		right - valueWidth - 12 - Math.max(...labels.map((label) => measure(sheet, label, SMALL)));
	const row = line(SMALL) + 1.5;
	for (const [label, value] of meta) {
		text(sheet, label, labelAt, { size: SMALL, color: MUTED });
		text(sheet, value, right, { size: SMALL, right: true });
		sheet.y -= row;
	}
	const center = sheet.y - FACE_PT / 2;
	textAt(sheet, t('document.preparedFor'), labelAt, centred(center, 0, SMALL), {
		size: SMALL,
		color: MUTED,
	});
	textAt(sheet, viewer, right, centred(center, 0, SMALL), { size: SMALL, right: true });
	drawFace(
		sheet,
		viewerName,
		right - measure(sheet, viewer, SMALL) - FACE_GAP - FACE_PT,
		center,
		FACE,
	);
	sheet.y = Math.min(sheet.y - FACE_PT, top - markHeight(markWidth));
	sheet.y -= 18;
	const eyebrow = 15 * PX;
	text(sheet, fit(sheet, t('document.eyebrow', { wgName }), CONTENT_WIDTH, eyebrow), MARGIN, {
		size: eyebrow,
		color: MUTED,
	});
	sheet.y -= line(eyebrow) + 6;
	const title = monthTitle(monthKey, locale);
	const size = shrink(sheet, title, CONTENT_WIDTH, 52 * PX, true);
	textAt(sheet, title, MARGIN, centred(sheet.y, size, size), { size, ...CUT, tracking: -0.035 });
	sheet.y -= size + SECTION;
}

/** The month's figures in one currency; the status of the flat stands beside the first. */
function drawTotals(
	sheet: Sheet,
	input: StatementPdfInput,
	part: StatementPart,
	t: DocumentT,
): void {
	const { statement, viewerId } = input;
	const viewerShare = part.members.find((member) => member.id === viewerId)?.shareCents ?? 0;
	const status = isEmptyMonth(statement)
		? { label: t('document.statusEmpty'), color: MUTED }
		: statement.settled
			? { label: t('document.statusSettled'), color: SETTLED }
			: { label: t('document.statusOpen'), color: OWES };
	const cells = [
		{ label: t('document.total'), value: money(part.totalCents, sheet, part.currency) },
		{ label: t('document.expenses'), value: String(part.items.length) },
		{ label: t('document.yourShare'), value: money(viewerShare, sheet, part.currency) },
	];
	const cell = CONTENT_WIDTH / 4;
	const pad = 12 * PX;
	const label = 12 * PX;
	const value = 22 * PX;
	const valueBox = line(value) * 0.9;
	const height = pad + line(label) + 3 + valueBox + pad;
	rule(sheet, INK, 2 * PX);
	const top = sheet.y;
	const columns =
		part === statement.parts[0] ? [...cells, { label: t('document.status'), value: '' }] : cells;
	columns.forEach((entry, index) => {
		const x = MARGIN + index * cell + (index === 0 ? 0 : pad);
		sheet.y = top - pad;
		text(sheet, entry.label, x, { size: label, color: MUTED });
		const valueTop = top - pad - line(label) - 3;
		if (index < cells.length) {
			const size = shrink(sheet, entry.value, cell - 2 * pad, value, true);
			textAt(sheet, entry.value, x, centred(valueTop, valueBox, size), { size, ...CUT });
		} else {
			const size = 15 * PX;
			const middle = valueTop - valueBox / 2;
			sheet.page.drawCircle({ x: x + 3, y: middle, size: 3, color: status.color });
			textAt(sheet, status.label, x + 6 + 8 * PX, centred(middle, 0, size), {
				size,
				color: status.color,
				bold: true,
			});
		}
		if (index > 0) {
			sheet.y = top;
			divider(sheet, MARGIN + index * cell, height);
		}
	});
	sheet.y = top - height;
	rule(sheet);
	sheet.y -= SECTION;
}

/** The statement of one WG and month as an A4 PDF for one member; the print view of the app is the same document. */
export async function renderStatementPdf(input: StatementPdfInput): Promise<Uint8Array> {
	const sheet = await createSheet(
		input.locale,
		input.statement.people.map((member) => member.name),
	);
	const t = serverT(input.locale, 'statement');
	sheet.doc.setTitle(`ManaWG ${monthTitle(input.statement.monthKey, input.locale)}`);
	sheet.doc.setCreator('ManaWG');
	sheet.doc.setProducer('ManaWG');
	drawHeader(sheet, input, t);
	const { statement } = input;
	const several = statement.parts.length > 1;
	statement.parts.forEach((part, index) => {
		if (several) {
			if (index > 0) sheet.y -= SECTION;
			// The heading stays on the page of the figures it names.
			ensure(sheet, 180);
			heading(sheet, currencyTitle(part.currency, input.locale));
		}
		drawTotals(sheet, input, part, t);
		drawMembers(sheet, statement, part, input.viewerId, t);
		if (!several) drawTransfers(sheet, statement, t);
		drawCategories(sheet, part, t);
		drawItems(sheet, part, statement.timeZone, t);
	});
	if (several) drawTransfers(sheet, statement, t);
	drawFooter(sheet, t);
	drawPageNumbers(sheet);
	return sheet.doc.save();
}
