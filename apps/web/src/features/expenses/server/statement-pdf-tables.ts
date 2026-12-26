import 'server-only';
import { formatDayMonthYear } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { dayMonthOptions } from '@/shared/i18n/locale';
import { monthTitle } from '../components/statement/statement-month';
import type { MonthlyStatement } from '../monthly-statement';
import {
	AMOUNT,
	balance,
	centred,
	type DocumentT,
	FACE_GAP,
	FACE_PT,
	line,
	money,
	NAME,
	person,
	ROW_PAD,
	SECTION,
	SMALL,
} from './statement-pdf-layout';
import {
	CONTENT_WIDTH,
	type Column,
	ensure,
	fit,
	heading,
	INK,
	MARGIN,
	MUTED,
	measure,
	OWES,
	PX,
	paragraph,
	ROW_RULE,
	rule,
	SETTLED,
	type Sheet,
	tableHead,
	text,
	textAt,
	wrap,
} from './statement-pdf-sheet';

export function drawMembers(
	sheet: Sheet,
	statement: MonthlyStatement,
	viewerId: string,
	t: DocumentT,
): void {
	heading(
		sheet,
		t('document.balances'),
		t('document.splitBetween', { count: statement.members.length }),
	);
	const month = monthTitle(statement.monthKey, sheet.locale);
	paragraph(
		sheet,
		t('document.balancesHint', { month, date: formatDayMonthYear(statement.asOf, sheet.locale) }),
		AMOUNT,
	);
	sheet.y -= 9;
	const right = MARGIN + CONTENT_WIDTH;
	const gap = 12 * PX;
	const columnWidth = (label: string, values: string[], size = AMOUNT) =>
		Math.max(measure(sheet, label, SMALL), ...values.map((value) => measure(sheet, value, size)));
	const balances = [
		t('document.balanceSettled'),
		...statement.open.map((row) => balance(row.cents, row.currency, sheet)),
	];
	const balanceAt = right;
	const shareAt = balanceAt - columnWidth(t('document.balance'), balances) - gap;
	const paidAt =
		shareAt -
		columnWidth(
			t('document.share'),
			statement.members.map((member) => money(member.shareCents, sheet)),
		) -
		gap;
	const personWidth =
		paidAt -
		columnWidth(
			t('document.paid'),
			statement.members.map((member) => money(member.paidCents, sheet)),
		) -
		gap -
		MARGIN;
	const columns: Column[] = [
		{ label: t('document.person'), x: MARGIN },
		{ label: t('document.paid'), x: paidAt, right: true },
		{ label: t('document.share'), x: shareAt, right: true },
		{ label: t('document.balance'), x: balanceAt, right: true },
	];
	tableHead(sheet, columns);
	for (const member of statement.members) {
		const open = statement.open.filter((row) => row.memberId === member.id);
		const lines = Math.max(1, open.length);
		const height = 2 * ROW_PAD + Math.max(line(NAME), lines * line(AMOUNT));
		if (ensure(sheet, height)) tableHead(sheet, columns);
		const top = sheet.y - ROW_PAD;
		const first = top - line(NAME) / 2;
		const tag = member.id === viewerId ? t('document.you') : '';
		const tagWidth = tag ? measure(sheet, tag, SMALL) + 6 : 0;
		const end = person(sheet, member.name, MARGIN, first, personWidth - tagWidth);
		if (tag) textAt(sheet, tag, end + 6, centred(first, 0, SMALL), { size: SMALL, color: MUTED });
		const base = centred(first, 0, AMOUNT);
		textAt(sheet, money(member.paidCents, sheet), columns[1]?.x ?? 0, base, {
			size: AMOUNT,
			right: true,
		});
		textAt(sheet, money(member.shareCents, sheet), columns[2]?.x ?? 0, base, {
			size: AMOUNT,
			right: true,
			color: MUTED,
		});
		if (open.length === 0) {
			textAt(sheet, t('document.balanceSettled'), right, base, {
				size: AMOUNT,
				right: true,
				color: MUTED,
			});
		}
		open.forEach((row, index) => {
			textAt(sheet, balance(row.cents, row.currency, sheet), right, base - index * line(AMOUNT), {
				size: AMOUNT,
				right: true,
				color: row.cents > 0 ? SETTLED : OWES,
			});
		});
		sheet.y -= height;
		rule(sheet);
	}
}

export function drawTransfers(sheet: Sheet, statement: MonthlyStatement, t: DocumentT): void {
	if (statement.transfers.length === 0) return;
	sheet.y -= SECTION;
	heading(sheet, t('document.settlement'));
	paragraph(sheet, t('document.settlementHint', { count: statement.transfers.length }), AMOUNT);
	sheet.y -= 9;
	rule(sheet);
	const right = MARGIN + CONTENT_WIDTH;
	const word = measure(sheet, t('document.transferTo'), NAME);
	const amounts = statement.transfers.map((transfer) =>
		money(transfer.cents, sheet, transfer.currency ?? 'EUR'),
	);
	const names =
		CONTENT_WIDTH -
		Math.max(...amounts.map((amount) => measure(sheet, amount, AMOUNT))) -
		12 -
		2 * (FACE_PT + FACE_GAP) -
		word -
		2 * FACE_GAP;
	for (const [index, transfer] of statement.transfers.entries()) {
		const height = 2 * ROW_PAD + line(NAME);
		ensure(sheet, height);
		const center = sheet.y - ROW_PAD - line(NAME) / 2;
		const base = centred(center, 0, NAME);
		const from = measure(sheet, transfer.fromName, NAME);
		const to = measure(sheet, transfer.toName, NAME);
		// A long name gives way first; two long names share the room.
		const fromRoom = from + to <= names ? from : Math.max(names / 2, names - to);
		const end = person(sheet, transfer.fromName, MARGIN, center, fromRoom + FACE_PT + FACE_GAP);
		textAt(sheet, t('document.transferTo'), end + FACE_GAP, base, { size: NAME, color: MUTED });
		person(
			sheet,
			transfer.toName,
			end + 2 * FACE_GAP + word,
			center,
			names - fromRoom + FACE_PT + FACE_GAP,
		);
		textAt(sheet, amounts[index] ?? '', right, centred(center, 0, AMOUNT), {
			size: AMOUNT,
			right: true,
		});
		sheet.y -= height;
		rule(sheet);
	}
}

export function drawCategories(sheet: Sheet, statement: MonthlyStatement, t: DocumentT): void {
	if (statement.items.length === 0) return;
	sheet.y -= SECTION;
	heading(sheet, t('document.categories'));
	rule(sheet);
	const right = MARGIN + CONTENT_WIDTH;
	for (const entry of statement.categories) {
		const height = 2 * ROW_PAD + line(NAME);
		ensure(sheet, height);
		const center = sheet.y - ROW_PAD - line(NAME) / 2;
		textAt(sheet, t(`document.category.${entry.category}`), MARGIN, centred(center, 0, NAME), {
			size: NAME,
		});
		textAt(sheet, money(entry.cents, sheet), right - 42, centred(center, 0, AMOUNT), {
			size: AMOUNT,
			right: true,
		});
		textAt(
			sheet,
			t('document.categoryShare', { share: entry.share }),
			right,
			centred(center, 0, SMALL),
			{
				size: SMALL,
				right: true,
				color: MUTED,
			},
		);
		sheet.y -= height;
		rule(sheet);
	}
}

export function drawItems(sheet: Sheet, statement: MonthlyStatement, t: DocumentT): void {
	if (statement.items.length === 0) return;
	const { locale } = sheet;
	sheet.y -= SECTION;
	heading(
		sheet,
		t('document.allExpenses'),
		t('document.entriesByDate', { count: statement.items.length }),
	);
	const right = MARGIN + CONTENT_WIDTH;
	const day = dateTimeFormat(locale, { ...dayMonthOptions(locale), timeZone: 'Europe/Berlin' });
	const gap = 12 * PX;
	const amountWidth = Math.max(
		measure(sheet, t('document.amount'), SMALL),
		...statement.items.map((item) => measure(sheet, money(item.amountCents, sheet), SMALL)),
	);
	const fromWidth = Math.min(
		CONTENT_WIDTH * 0.4,
		Math.max(
			measure(sheet, t('document.from'), SMALL),
			...statement.items.map((item) =>
				item.payerName
					? FACE_PT + FACE_GAP + measure(sheet, item.payerName, AMOUNT)
					: measure(sheet, t('document.formerMember'), AMOUNT),
			),
		),
	);
	const fromAt = right - amountWidth - gap - fromWidth;
	const descriptionAt = MARGIN + 64 * PX + gap;
	const descriptionWidth = fromAt - gap - descriptionAt;
	const columns: Column[] = [
		{ label: t('document.date'), x: MARGIN },
		{ label: t('document.description'), x: descriptionAt },
		{ label: t('document.from'), x: fromAt },
		{ label: t('document.amount'), x: right, right: true },
	];
	tableHead(sheet, columns);
	const pad = 8 * PX;
	for (const item of statement.items) {
		const lines = wrap(sheet, item.description, descriptionWidth, AMOUNT);
		if (lines.length > 3)
			lines.splice(2, lines.length, fit(sheet, lines.slice(2).join(' '), descriptionWidth, AMOUNT));
		const height = 2 * pad + Math.max(FACE_PT, lines.length * line(AMOUNT));
		if (ensure(sheet, height)) tableHead(sheet, columns);
		const first = sheet.y - pad - Math.max(FACE_PT, line(AMOUNT)) / 2;
		textAt(sheet, day.format(new Date(item.occurredAt)), MARGIN, centred(first, 0, SMALL), {
			size: SMALL,
			color: MUTED,
		});
		lines.forEach((entry, index) => {
			textAt(sheet, entry, descriptionAt, centred(first - index * line(AMOUNT), 0, AMOUNT), {
				size: AMOUNT,
			});
		});
		if (item.payerName) {
			person(sheet, item.payerName, fromAt, first, fromWidth, AMOUNT);
		} else {
			textAt(
				sheet,
				fit(sheet, t('document.formerMember'), fromWidth, AMOUNT),
				fromAt,
				centred(first, 0, AMOUNT),
				{
					size: AMOUNT,
					color: MUTED,
				},
			);
		}
		textAt(sheet, money(item.amountCents, sheet), right, centred(first, 0, SMALL), {
			size: SMALL,
			right: true,
		});
		sheet.y -= height;
		rule(sheet, ROW_RULE);
	}
	const height = 3 * ROW_PAD + line(AMOUNT);
	ensure(sheet, height);
	rule(sheet, INK, 0.75);
	const base = centred(sheet.y - ROW_PAD * 1.2 - line(AMOUNT) / 2, 0, AMOUNT);
	textAt(sheet, t('document.sum'), MARGIN, base, { size: AMOUNT, bold: true });
	textAt(sheet, money(statement.totalCents, sheet), right, base, {
		size: AMOUNT,
		right: true,
		bold: true,
	});
	sheet.y -= height;
}

export function drawFooter(sheet: Sheet, t: DocumentT): void {
	const gap = 30;
	const column = (CONTENT_WIDTH - gap) / 2;
	const keys = ['howWeCalculate', 'note'] as const;
	const bodies = keys.map((key) => wrap(sheet, t(`document.${key}Body`), column, SMALL));
	const lines = Math.max(...bodies.map((body) => body.length));
	const height = 20 * PX + line(SMALL) + 3 + lines * SMALL * 1.625;
	sheet.y -= SECTION;
	ensure(sheet, height);
	rule(sheet);
	sheet.y -= 20 * PX;
	const top = sheet.y;
	keys.forEach((key, index) => {
		const x = MARGIN + index * (column + gap);
		sheet.y = top;
		text(sheet, t(`document.${key}`), x, { size: SMALL, bold: true });
		sheet.y -= line(SMALL) + 3;
		for (const entry of bodies[index] ?? []) {
			text(sheet, entry, x, { size: SMALL, color: MUTED });
			sheet.y -= SMALL * 1.625;
		}
	});
}
