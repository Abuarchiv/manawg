import assert from 'node:assert/strict';
import test from 'node:test';
import { PDFDocument, PDFPage } from 'pdf-lib';
import { formatMoney } from '@/core/utils/money';
import { SUPPORTED_CURRENCIES } from '@/core/validators/currencies';
import { LOCALES } from '@/shared/i18n/locale';
import type { MonthlyStatement } from '../monthly-statement';
import { renderStatementPdf, statementPdfFilename } from './statement-pdf';
import { balance, money } from './statement-pdf-layout';
import { CONTENT_WIDTH, createSheet, MARGIN, OWES, SETTLED } from './statement-pdf-sheet';

type Part = MonthlyStatement['parts'][number];

/** A statement with one part in euros; `overrides` may replace fields of the statement or the part. */
function statement(overrides: Partial<MonthlyStatement> & Partial<Part> = {}): MonthlyStatement {
	const {
		currency = 'EUR',
		totalCents = 12345,
		items = [
			{
				id: 'e1',
				occurredAt: '2026-09-03T10:00:00Z',
				description: 'Strom & Gas €',
				payerName: 'Jürgen',
				category: 'housing',
				amountCents: 12345,
			},
		],
		categories = [{ category: 'housing', cents: 12345, share: 100 }],
		members = [
			{ id: 'a', name: 'Jürgen', paidCents: 12345, shareCents: 4115 },
			{ id: 'b', name: 'Zoë', paidCents: 0, shareCents: 4115 },
			{ id: 'c', name: 'Łukasz', paidCents: 0, shareCents: 4115 },
			{ id: 'd', name: '🙂 Mia', paidCents: 0, shareCents: 0 },
		],
		...rest
	} = overrides;
	return {
		monthKey: '2026-09',
		timeZone: 'Europe/Berlin',
		currency,
		parts: [{ currency, totalCents, items, categories, members }],
		people: members.map(({ id, name }) => ({ id, name })),
		open: [
			{ memberId: 'a', name: 'Jürgen', currency: 'EUR', cents: 8230 },
			{ memberId: 'b', name: 'Zoë', currency: 'EUR', cents: -4115 },
			{ memberId: 'c', name: 'Łukasz', currency: 'USD', cents: -4115 },
		],
		transfers: [
			{ fromId: 'b', toId: 'a', fromName: 'Zoë', toName: 'Jürgen', cents: 4115, currency: 'EUR' },
		],
		settled: false,
		asOf: '2026-10-02T08:00:00Z',
		...rest,
	};
}

const input = {
	wgName: 'Kastanienallee 🙂',
	shareCode: 'KST4821X',
	locale: 'de' as const,
	viewerId: 'a',
	viewerName: 'Jürgen',
};

test('the PDF is a readable document with names outside the font', async () => {
	const bytes = await renderStatementPdf({ ...input, statement: statement() });
	assert.equal(Buffer.from(bytes.slice(0, 5)).toString('latin1'), '%PDF-');
	const doc = await PDFDocument.load(bytes);
	assert.ok(doc.getPageCount() >= 1);
	const [page] = doc.getPages();
	assert.deepEqual(
		[Math.round(page?.getWidth() ?? 0), Math.round(page?.getHeight() ?? 0)],
		[595, 842],
	);
});

test('a statement without expenses or open balances still renders', async () => {
	const bytes = await renderStatementPdf({
		...input,
		locale: 'en',
		statement: statement({ items: [], categories: [], totalCents: 0, open: [], transfers: [] }),
	});
	assert.ok((await PDFDocument.load(bytes)).getPageCount() >= 1);
});

test('a long expense list continues on further pages', async () => {
	const items = Array.from({ length: 80 }, (_, index) => ({
		id: `e${index}`,
		occurredAt: '2026-09-03T10:00:00Z',
		description: `Einkauf ${index} ${'sehr langer Text '.repeat(12)}`,
		payerName: 'Jürgen',
		category: 'groceries' as const,
		amountCents: 100,
	}));
	const bytes = await renderStatementPdf({ ...input, statement: statement({ items }) });
	assert.ok((await PDFDocument.load(bytes)).getPageCount() > 1);
});

test('the file name carries the month and the language', () => {
	assert.equal(statementPdfFilename('2026-09', 'de'), 'ManaWG-Abrechnung-2026-09.pdf');
	assert.equal(statementPdfFilename('2026-09', 'en'), 'ManaWG-statement-2026-09.pdf');
});

test('names from Central and Eastern Europe, Turkey, Greece and Cyrillic keep their letters', async () => {
	const { safe } = await createSheet('de');
	for (const name of [
		'Łukasz Wójcik',
		'Ayşe Yılmaz',
		'İbrahim Gök',
		'Ştefan Ţară',
		'Đorđe Øster',
		'Ödön Hűvös',
		'Žaneta Čech',
		'Νίκος',
		'Дмитрий Ёлкин',
		'Олена Ґудзь',
		'Ɓaba µ',
		'Nguyễn Văn ₫',
		'Ọlá ₦ ₴ ₽',
	]) {
		assert.equal(safe(name), name);
	}
});

test('text outside the font falls back to a plain space, the base letter or a question mark, and emoji are dropped', async () => {
	const { safe } = await createSheet('de');
	assert.equal(safe('Zoë'), 'Zoë');
	assert.equal(safe('\u04c2'), '\u0436');
	assert.equal(safe('🙂 Mia'), 'Mia');
	assert.equal(safe('Kastanienallee 🏠 12 👩🏽‍🍳'), 'Kastanienallee 12');
	assert.equal(safe('日本'), '??');
	assert.equal(safe('🙂'), '?');
	assert.equal(safe('👩🏽‍🍳 🏠'), '?');
	assert.equal(safe(''), '');
	assert.equal(safe('   '), '');
	assert.equal(safe('a\u00a0b\u202fc\td'), 'a b c d');
	assert.equal(safe('A → B'), 'A → B');
});

interface DrawnText {
	text: string;
	color: unknown;
}

/** Renders the statement and returns every string drawn on a page, in drawing order. */
async function drawnTexts(
	next: MonthlyStatement,
	locale: 'de' | 'en' = 'de',
): Promise<DrawnText[]> {
	const drawn: DrawnText[] = [];
	const original = PDFPage.prototype.drawText;
	PDFPage.prototype.drawText = function record(this: PDFPage, value, options) {
		drawn.push({ text: value, color: options?.color });
		return original.call(this, value, options);
	};
	try {
		await renderStatementPdf({ ...input, locale, statement: next });
	} finally {
		PDFPage.prototype.drawText = original;
	}
	return drawn;
}

const texts = (drawn: DrawnText[], value: string) => drawn.filter((entry) => entry.text === value);

/** The text drawn right before and two places after the one `connector` of the transfer row. */
function transferParties(
	drawn: DrawnText[],
	connector: string,
): [string | undefined, string | undefined] {
	const at = drawn.findIndex((entry) => entry.text === connector);
	return [drawn[at - 1]?.text, drawn[at + 2]?.text];
}

test('the PDF draws the statement number, the period and the totals', async () => {
	const drawn = await drawnTexts(statement());
	assert.equal(texts(drawn, 'MWG-2609-KST').length, 1);
	assert.equal(texts(drawn, '01.09. – 30.09.2026').length, 1);
	assert.equal(texts(drawn, '123,45 €').length, 5);
	assert.equal(texts(drawn, '100 %').length, 1);
});

test('a negative balance is drawn red with the minus sign of the app and a positive one green with a plus sign', async () => {
	const drawn = await drawnTexts(statement());
	assert.deepEqual(
		texts(drawn, '\u221241,15 €').map((entry) => entry.color),
		[OWES],
	);
	assert.deepEqual(
		texts(drawn, '\u221241,15 $').map((entry) => entry.color),
		[OWES],
	);
	assert.deepEqual(
		texts(drawn, '+82,30 €').map((entry) => entry.color),
		[SETTLED],
	);
	assert.equal(texts(drawn, 'ausgeglichen').length, 1);
});

test('the open status is red and the settled status green', async () => {
	const open = await drawnTexts(statement());
	assert.ok(texts(open, 'Offen').some((entry) => entry.color === OWES));
	assert.equal(texts(open, 'Ausgeglichen').length, 0);
	const settled = await drawnTexts(statement({ settled: true }));
	assert.deepEqual(
		texts(settled, 'Ausgeglichen').map((entry) => entry.color),
		[SETTLED],
	);
	assert.ok(!texts(settled, 'Offen').some((entry) => entry.color === OWES));
});

test('the PDF is made for one person: their name after "Erstellt für" and their share', async () => {
	const drawn = await drawnTexts(statement());
	assert.equal(texts(drawn, 'Erstellt für').length, 1);
	assert.equal(texts(drawn, 'Dein Anteil').length, 1);
	const share = drawn.findIndex((entry) => entry.text === 'Dein Anteil') + 1;
	assert.equal(drawn[share]?.text, '41,15 €');
});

test('every person is a face with two letters', async () => {
	const drawn = await drawnTexts(statement());
	assert.ok(texts(drawn, 'Jü').length >= 3);
	assert.ok(texts(drawn, 'Zo').length >= 1);
});

test('names in Cyrillic and Greek are drawn in the fallback font and stay readable', async () => {
	const names = ['Дмитрий Ёлкин', 'Νίκος Παπαδόπουλος'];
	const drawn = await drawnTexts(
		statement({
			members: names.map((name, index) => ({
				id: `n${index}`,
				name,
				paidCents: 0,
				shareCents: 0,
			})),
			open: [],
			transfers: [],
		}),
	);
	for (const name of names) assert.ok(texts(drawn, name).length >= 1, name);
	assert.ok(drawn.every((entry) => !/\?{2}/.test(entry.text)));
});

test('the transfer names who pays whom', async () => {
	const drawn = await drawnTexts(statement());
	assert.deepEqual(transferParties(drawn, 'an'), ['Zoë', 'Jürgen']);
});

test('the transfer keeps both parties when a name is only emoji', async () => {
	const [transfer] = statement().transfers;
	assert.ok(transfer);
	const emojiTo = await drawnTexts(
		statement({ transfers: [{ ...transfer, fromName: 'Ben', toName: '🙂' }] }),
	);
	assert.deepEqual(transferParties(emojiTo, 'an'), ['Ben', '?']);
	const emojiFrom = await drawnTexts(
		statement({ transfers: [{ ...transfer, fromName: '🙂', toName: 'Ben' }] }),
	);
	assert.deepEqual(transferParties(emojiFrom, 'an'), ['?', 'Ben']);
});

test('an expense without a payer shows the former member label', async () => {
	const [item] = statement().parts[0]?.items ?? [];
	assert.ok(item);
	const drawn = await drawnTexts(statement({ items: [{ ...item, payerName: null }] }));
	assert.equal(texts(drawn, 'Ehemaliges Mitglied').length, 1);
});

test('every line stays inside the page margins for a 100-character WG name', async () => {
	const original = PDFPage.prototype.drawText;
	const bounds: Array<{ value: string; left: number; right: number }> = [];
	PDFPage.prototype.drawText = function record(this: PDFPage, value, options) {
		const { x = 0, size = 0, font } = options ?? {};
		bounds.push({ value, left: x, right: x + (font?.widthOfTextAtSize(value, size) ?? 0) });
		return original.call(this, value, options);
	};
	try {
		for (const locale of LOCALES) {
			await renderStatementPdf({
				...input,
				wgName: 'W'.repeat(100),
				locale,
				statement: statement(),
			});
		}
	} finally {
		PDFPage.prototype.drawText = original;
	}
	assert.ok(bounds.length > 0);
	for (const { value, left, right } of bounds) {
		assert.ok(left >= MARGIN - 0.01, `"${value}" starts at ${left}`);
		assert.ok(right <= MARGIN + CONTENT_WIDTH + 0.01, `"${value}" ends at ${right}`);
	}
});

test('a month in two currencies shows each with its own sum', async () => {
	const base = statement();
	const [euro] = base.parts;
	assert.ok(euro);
	const yen = { ...euro, currency: 'JPY', totalCents: 9000, categories: [], items: [] };
	const drawn = await drawnTexts({ ...base, parts: [euro, yen] });
	assert.equal(texts(drawn, 'Euro (EUR)').length, 1);
	assert.equal(texts(drawn, 'Japanischer Yen (JPY)').length, 1);
	assert.ok(texts(drawn, '9.000 ¥').length >= 1);
	assert.equal(texts(drawn, 'Status').length, 1);
	assert.equal(texts(drawn, 'an').length, 1);
});

test('the money of every currency can be drawn in every language', async () => {
	for (const locale of LOCALES) {
		const sheet = await createSheet(locale);
		const semibold = new Set(sheet.bold.getCharacterSet());
		for (const currency of SUPPORTED_CURRENCIES) {
			for (const value of [money(1234567, sheet, currency), balance(-1234567, currency, sheet)]) {
				assert.equal(sheet.safe(value), value.replace(/\s+/g, ' '), `${locale} ${currency}`);
				for (const char of sheet.safe(value)) {
					const code = char.codePointAt(0) ?? -1;
					assert.ok(semibold.has(code) || !sheet.known.has(code), `${locale} ${currency} bold`);
				}
			}
		}
	}
});

test('a sign the fonts lack is written as the ISO code', async () => {
	const sheet = await createSheet('en');
	assert.equal(money(123456, sheet, 'BDT'), 'BDT 1,234.56');
	assert.equal(balance(-500, 'KHR', sheet), '−KHR 5.00');
	assert.equal(money(1234, sheet, 'KWD'), formatMoney(1234, 'KWD', { locale: 'en' }));
});
