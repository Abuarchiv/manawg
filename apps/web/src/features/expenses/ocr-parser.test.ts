import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { deferred } from '../../../tests/support/deferred';
import { DESCRIPTION_MAX_LENGTH } from './expense-constants';

type WorkerOptions = { errorHandler?: (message: string) => void };
type CreateWorker = (langs?: unknown, oem?: unknown, options?: WorkerOptions) => Promise<unknown>;
let tesseractMock: { createWorker: CreateWorker } = { createWorker: async () => ({}) };
mock.module('tesseract.js', {
	namedExports: {
		createWorker: (langs?: unknown, oem?: unknown, options?: WorkerOptions) =>
			tesseractMock.createWorker(langs, oem, options),
	},
});

const { OcrInitializationError, parseOcrText, parseReceipt, runOcrOnImage } = await import('./ocr');
const contextDate = '2026-09-27T00:00:00.000Z';
const reloadRequired = (error: unknown) =>
	error instanceof OcrInitializationError && error.requiresReload;

function setTesseractMock(createWorker: CreateWorker) {
	tesseractMock = { createWorker };
}

async function assertRejectsWithin(
	promise: Promise<unknown>,
	timeoutMs: number,
	errorPattern: RegExp | ((error: unknown) => boolean),
) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		await assert.rejects(
			Promise.race([
				promise,
				new Promise((_, reject) => {
					timer = setTimeout(() => reject(new Error('Test deadline expired')), timeoutMs);
				}),
			]),
			errorPattern,
		);
	} finally {
		clearTimeout(timer);
	}
}

test('dot, comma, and correctly grouped decimal amounts become euro cents', () => {
	const amounts = [
		'Brot 12.34 EUR',
		'Brot 12,34 EUR',
		'Brot 12.34EUR',
		'Brot 12345.67 EUR',
		'Brot 12345,67 EUR',
		'Brot 1.234,56 EUR',
		'Brot 1,234.56 EUR',
	];
	assert.deepEqual(
		amounts.map((text) =>
			parseOcrText(text, 'EUR', contextDate).expenses.map((expense) => expense.amountCents),
		),
		[[1234], [1234], [1234], [1_234_567], [1_234_567], [123_456], [123_456]],
	);
});

test('dates are not imported as amounts and a real amount after a date remains parseable', () => {
	assert.deepEqual(parseOcrText('Datum 27.09.2026', 'EUR', contextDate).expenses, []);
	const [expense] = parseOcrText('Datum 27.09.2026 Brot 12.34 EUR', 'EUR', contextDate).expenses;
	assert.ok(expense);
	assert.equal(expense.amountCents, 1234);
	assert.equal(expense.date, '2026-09-27T12:00:00.000Z');
});

test('an amount followed by a date, time or count on the same line is still imported', () => {
	for (const text of [
		'Pizza 24,50 € 12.05.2026',
		'Pizza 24,50 am 12.05.26',
		'Pizza 24,50 € 18:30',
		'Pizza 24,50 (2 Personen)',
		'Pizza 24,50 € Tisch 4',
	]) {
		const [expense] = parseOcrText(text, 'EUR', contextDate).expenses;
		assert.equal(expense?.amountCents, 2450, text);
	}
	const [dated] = parseOcrText('Pizza 24,50 € 12.05.2026', 'EUR', contextDate).expenses;
	assert.equal(dated?.date, '2026-05-12T12:00:00.000Z');
});

test('a thousands group that starts with zero is rejected', () => {
	for (const text of ['Brot 0.001,00 EUR', 'Brot 0,001.00 EUR']) {
		assert.deepEqual(parseOcrText(text, 'EUR', contextDate).expenses, [], text);
	}
});

test('partial, malformed-grouping, over-precision, and over-limit tokens are rejected whole', () => {
	for (const text of [
		'Brot 12,345 EUR',
		'Brot 12.345 EUR',
		'Brot 1234.567 EUR',
		'Brot 1.23.4,56 EUR',
		'Brot 1,23,4.56 EUR',
		'Brot 1\u00a0234,56 EUR',
		'Brot 1\u202f234.56 EUR',
		"Brot 1'234.56 EUR",
		'Brot 1 234,56 EUR',
		'Brot 1  234,56 EUR',
		'Brot 1\u00a0\u00a0234,56 EUR',
		'Brot 12 34,56 EUR',
		'Brot 1234 567,89 EUR',
		'Brot 10000000.01 EUR',
		'Brot123,45 EUR',
		'Brot 123,45X EUR',
	]) {
		assert.deepEqual(parseOcrText(text, 'EUR', contextDate).expenses, [], text);
	}
});

test('signed, foreign-currency, and percentage tokens are not treated as EUR amounts', () => {
	for (const text of [
		'Brot -12,34 EUR',
		'Brot - 12,34 EUR',
		'Brot 12,34- EUR',
		'Brot 12,34 - EUR',
		'Brot −12,34 EUR',
		'Brot − 12,34 EUR',
		'Brot 12,34+ EUR',
		'Brot 12.34 USD',
		'Brot USD 12.34',
		'Brot CHF 12,34',
		'Brot GBP 12,34',
		'Brot $12.34',
		'Brot 12.34 $',
		'Rabatt 12,34%',
		'Rabatt 12,34 %',
	]) {
		assert.deepEqual(parseOcrText(text, 'EUR', contextDate).expenses, [], text);
	}
});

test('a nonbreaking space between label and amount remains a valid boundary', () => {
	const [expense] = parseOcrText('Brot\u00a012,34 EUR', 'EUR', contextDate).expenses;
	assert.equal(expense?.amountCents, 1234);
});

test('separate amounts on one line still select the final amount', () => {
	const [expense] = parseOcrText('Brot 12,34 56,78 EUR', 'EUR', contextDate).expenses;
	assert.equal(expense?.amountCents, 5678);
});

test('a timed-out module load does not start a worker when it resolves late', async () => {
	const moduleLoad = deferred();
	let workerStarts = 0;
	setTesseractMock(() => {
		workerStarts += 1;
		return Promise.resolve({
			recognize: async () => ({ data: { text: '' } }),
			terminate: async () => {},
		});
	});
	await assertRejectsWithin(
		runOcrOnImage(new Blob(), undefined, {
			loadTesseract: () => moduleLoad.promise as never,
			initTimeoutMs: 10,
		}),
		250,
		reloadRequired,
	);
	moduleLoad.resolve(tesseractMock);
	await new Promise((resolve) => setImmediate(resolve));
	assert.equal(workerStarts, 0);
});

test('a late worker is terminated if createWorker resolves after the init timeout', async () => {
	const workerInit = deferred();
	const terminated = deferred();
	let terminateCount = 0;
	const worker = {
		recognize: async () => ({ data: { text: 'unused' } }),
		terminate: async () => {
			terminateCount += 1;
			terminated.resolve();
		},
	};
	setTesseractMock(() => workerInit.promise);
	// The module load resolves at once, so the timeout can only hit the pending createWorker.
	await assertRejectsWithin(
		runOcrOnImage(new Blob(), undefined, {
			initTimeoutMs: 10,
			loadTesseract: async () => tesseractMock as never,
		}),
		250,
		reloadRequired,
	);
	workerInit.resolve(worker);
	await terminated.promise;
	assert.equal(terminateCount, 1);
});

test('recognition timeout terminates an initialized worker', async () => {
	let terminateCount = 0;
	setTesseractMock(async () => ({
		recognize: () => new Promise(() => {}),
		terminate: async () => {
			terminateCount += 1;
		},
	}));
	await assertRejectsWithin(
		runOcrOnImage(new Blob(), undefined, { recognitionTimeoutMs: 10 }),
		250,
		/recognition timed out/i,
	);
	assert.equal(terminateCount, 1);
});

test('worker errors during recognition reject and terminate the initialized worker', async () => {
	let terminateCount = 0;
	setTesseractMock(async (_langs, _oem, options) => ({
		recognize: () => {
			queueMicrotask(() => options?.errorHandler?.('recognition failed'));
			return new Promise(() => {});
		},
		terminate: async () => {
			terminateCount += 1;
		},
	}));
	await assertRejectsWithin(
		runOcrOnImage(new Blob(), undefined, { recognitionTimeoutMs: 100 }),
		250,
		/recognition failed/,
	);
	assert.equal(terminateCount, 1);
});

test('optional runner seam still bypasses Tesseract', async () => {
	let createCalls = 0;
	setTesseractMock(() => {
		createCalls += 1;
		return new Promise(() => {});
	});
	assert.equal(
		await runOcrOnImage(new Blob(), { recognize: async () => 'runner text' }),
		'runner text',
	);
	assert.equal(createCalls, 0);
});

test('only a Spanish interface loads the Spanish model', async () => {
	const requested: unknown[] = [];
	setTesseractMock(async (langs) => {
		requested.push(langs);
		return { recognize: async () => ({ data: { text: '' } }), terminate: async () => {} };
	});
	await runOcrOnImage(new Blob());
	await runOcrOnImage(new Blob(), undefined, { locale: 'en' });
	await runOcrOnImage(new Blob(), undefined, { locale: 'es' });
	assert.deepEqual(requested, ['deu+eng', 'deu+eng', 'spa+deu+eng']);
});

test('SDK init errors reject promptly and repeated attempts do not spawn another pending worker', async () => {
	let createCalls = 0;
	setTesseractMock((_langs, _oem, options) => {
		createCalls += 1;
		queueMicrotask(() => options?.errorHandler?.('TypeError: Failed to fetch language data'));
		return new Promise(() => {});
	});
	const runtime = { loadTesseract: async () => tesseractMock as never, initTimeoutMs: 100 };
	await assertRejectsWithin(runOcrOnImage(new Blob(), undefined, runtime), 250, reloadRequired);
	await assert.rejects(runOcrOnImage(new Blob(), undefined, runtime), reloadRequired);
	assert.equal(createCalls, 1);
});

test('an OCR description is capped at the description limit', () => {
	const text = `${'a'.repeat(DESCRIPTION_MAX_LENGTH - 1)} ${'b'.repeat(100)} 12,34 EUR`;
	const [expense] = parseOcrText(text, 'EUR', contextDate).expenses;
	assert.equal(expense?.description, 'a'.repeat(DESCRIPTION_MAX_LENGTH - 1));
});

test('a single pathological OCR line yields no expense', () => {
	assert.deepEqual(parseOcrText(`${'1.'.repeat(50_000)}x 5,00`, 'EUR', contextDate).expenses, []);
});

test('a normal receipt line still parses next to an overlong one', () => {
	const text = `${'1.'.repeat(50_000)}x 5,00\nRewe 12,34`;
	const [expense] = parseOcrText(text, 'EUR', contextDate).expenses;
	assert.equal(expense?.amountCents, 1234);
});

const receiptNow = new Date('2026-12-29T10:00:00.000Z');
const receipt = (text: string) => parseReceipt(text, receiptNow, 'de', 'EUR');
const REWE =
	'REWE\nMilch 1,19 A\nBrot 2,49 A\nSUMME EUR 3,68\nBar 5,00\nRückgeld 1,32\nMwSt 7% 0,24';

test('a receipt is read as its total and shop', () => {
	const read = receipt(REWE);
	assert.equal(read.amountCents, 368);
	assert.equal(read.merchant, 'REWE');
	assert.equal(read.date, null);
});

test('cash, change and tax lines drop out and only the total starts selected', () => {
	assert.deepEqual(
		receipt(REWE).lines.map((line) => [line.description, line.amountCents, !line.unselected]),
		[
			['Milch A', 119, false],
			['Brot A', 249, false],
			['REWE', 368, true],
		],
	);
});

test('a plausible or ISO date counts from anywhere in the text', () => {
	const read = receipt('Pizza 12,00\n28.12.2026');
	assert.equal(read.date, '2026-12-28T12:00:00.000Z');
	assert.equal(read.lines[0]?.date, '2026-12-28T12:00:00.000Z');
	assert.equal(receipt('Pizza 12,00\n2024-03-01').date, '2024-03-01T12:00:00.000Z');
	for (const text of ['Version 1.2.24\nPizza 12,00', 'Pizza 12,00\nbis 30.01.2027']) {
		assert.equal(receipt(text).date, null, text);
	}
});

test('a total label may stand on the line above its amount', () => {
	const read = receipt('Summe\n12,50');
	assert.equal(read.amountCents, 1250);
	assert.deepEqual(
		read.lines.map((line) => [line.description, line.amountCents]),
		[['Summe', 1250]],
	);
});

test('a total that names its tax still counts, a tax total does not', () => {
	assert.equal(receipt('Brot 2,49\nSumme inkl. MwSt 3,68').amountCents, 368);
	assert.equal(receipt('Total 3.68\nTotal VAT 0.24').amountCents, 368);
});

test('without a total word the largest amount above the change block counts', () => {
	assert.equal(receipt('Milch 1,19\nBrot 2,49\nBar 5,00\nRückgeld 1,32').amountCents, 249);
});

test('a place called a bar is not a cash line', () => {
	assert.equal(receipt('Sushi Bar 24,50').amountCents, 2450);
});

test('a payment card is not a payer', () => {
	for (const text of ['Paid by card Visa\nPizza 12,00', 'Bezahlt von Karte\nPizza 12,00']) {
		assert.equal(receipt(text).lines[0]?.paidByName, '\u001F', text);
	}
	assert.equal(receipt('Pizza 12,00\nPaid by Cara').lines[0]?.paidByName, 'Cara');
});

test('without a total label every row of a list of expenses stays selected', () => {
	const read = receipt(
		'12.12.2026 Pizza 12,00\n13.12.2026 Getränke 8,00\n14.12.2026 Putzmittel 5,50',
	);
	assert.equal(read.amountCents, 1200);
	assert.deepEqual(
		read.lines.map((line) => [line.amountCents, !line.unselected]),
		[
			[1200, true],
			[800, true],
			[550, true],
		],
	);
});

test('a payment word read without its accent is not a payer', () => {
	assert.equal(receipt('Pizza 12,00\nBezahlt von RUCKGELD').lines[0]?.paidByName, '\u001F');
});

test('reads a space between thousands groups, not between a count and its price', () => {
	for (const space of [' ', '\u00A0', '\u202F']) {
		const amount = `1${space}234,50`;
		const zloty = parseReceipt(`Suma ${amount} zł`, receiptNow, 'de', 'PLN');
		assert.equal(zloty.amountCents, 123450);
		assert.equal(receipt(`Total\n${amount} €`).amountCents, 123450);
	}
	assert.equal(receipt('REWE\n1\u202F234,50 €').amountCents, 123450);
	// "2 150,00" on an item line may as well be two pieces of 150,00.
	assert.equal(receipt('Stuhl 2 150,00\nTotal 300,00').lines.length, 1);
	assert.equal(receipt('Milch 2 1,19\nSumme 2,38').amountCents, 238);
});

test('a subtotal is not the total when a total follows', () => {
	const labels = [
		...['Sub Total', 'Sub-total', 'Subtotal', 'Zwischensumme', 'Sous-total', 'Subtotale'],
		...['Subtotaal', 'Suma częściowa', 'Ara toplam'],
	];
	for (const label of labels) {
		const read = receipt(`${label} 20,00\nRabatt -2,00\nTotal 18,00`);
		assert.equal(read.amountCents, 1800, label);
		assert.equal(read.lines.length, 1, label);
	}
	// Without a total it still sums up the receipt.
	assert.equal(receipt('Brot 2,00\nMilch 1,00\nZwischensumme 3,00').amountCents, 300);
});

test('a subtotal never beats a larger total under an unknown label', () => {
	for (const label of ['Endbetrag', 'Rechnungsbetrag', 'Zu begleichen']) {
		const text = `Pizza 20,00\nZwischensumme 20,00\nTrinkgeld 2,00\n${label} 22,00`;
		assert.equal(receipt(text).amountCents, 2200, label);
	}
	// On a tie the sum wins over the item that costs the same.
	const read = receipt('REWE\nPizza 20,00\nZwischensumme 20,00');
	assert.deepEqual(
		read.lines.filter((line) => !line.unselected).map((line) => line.description),
		['REWE'],
	);
});

test('a payment line never becomes the shop', () => {
	for (const line of [
		'Paid by Visa *1234',
		'Bezahlt mit Karte',
		'Payé par carte',
		'Visa **** **** **** 1234',
		'EC-Karte XXXX1234',
		'Kredi kartı ile ödendi',
		'VISA DEBIT XXXX1234',
		'VISA CREDIT ****1234',
	]) {
		assert.equal(receipt(`${line}\nPizza 12,00\nTotal 12,00`).merchant, null, line);
	}
	assert.equal(receipt('Visa Center\nTotal 12,00').merchant, 'Visa Center');
});

test('a separator line of mask characters does not stall the parser', () => {
	for (const mask of ['*', 'x', '#']) {
		const started = performance.now();
		const read = receipt(`REWE\n${mask.repeat(48)}\nPizza 12,00\nTotal 12,00`);
		assert.equal(read.amountCents, 1200, mask);
		assert.ok(performance.now() - started < 1000, mask);
	}
});

test('a yen receipt has no decimals', () => {
	const inYen = (text: string) => parseReceipt(text, receiptNow, 'en', 'JPY').amountCents;
	for (const text of ['Total 1,280', 'Total 1.280', 'Total ¥1280', 'Total\n1280', 'Milk ￥1280']) {
		assert.equal(inYen(text), 1280, text);
	}
	// A postcode, a time and an amount of another currency are none.
	for (const text of ['1500001 Tokyo', 'Open 18:30', 'Total 12,80 €', 'Total USD 12']) {
		assert.equal(inYen(text), null, text);
	}
});

test('a dinar receipt has three decimals', () => {
	const inDinar = (text: string) => parseReceipt(text, receiptNow, 'en', 'KWD').amountCents;
	assert.equal(inDinar('Total KWD 3.250'), 3250);
	assert.equal(inDinar('Total 3,250 KWD'), 3250);
	assert.equal(inDinar('Total 1,234.500'), 1_234_500);
	assert.equal(inDinar('Total 3.25'), null);
});

test('an amount in another currency than the receipt is read in is left out', () => {
	const inFrancs = (text: string) => parseReceipt(text, receiptNow, 'de', 'CHF');
	assert.equal(inFrancs('Total CHF 12.50').amountCents, 1250);
	assert.equal(inFrancs('Total CHF12.50\nEUR 13.40').amountCents, 1250);
	assert.equal(inFrancs('Total 12,50 €').amountCents, null);
	assert.equal(inFrancs('Total CHF 12.50').lines[0]?.currency, 'CHF');
	assert.equal(receipt('Total 12,50 zł').amountCents, null);
});

test('a receipt with the dollar sign of its own country gives its total', () => {
	const total = (text: string, currency: string) =>
		parseReceipt(text, receiptNow, 'en', currency).amountCents;
	assert.equal(total('ARROZ 5,00\nTOTAL R$ 12,50', 'BRL'), 1250);
	assert.equal(total('ARROZ R$5,00\nTOTAL R$12,50', 'BRL'), 1250);
	assert.equal(total('Rice 20.00\nTOTAL HK$ 120.00', 'HKD'), 12_000);
	assert.equal(total('Tea 2.00\nTOTAL US$ 12.00', 'HKD'), 200);
	assert.equal(total('Tea 2.00\nTOTAL US$ 12.00', 'USD'), 1200);
	assert.equal(total('Tea 2.00\nTOTAL $ 12.00', 'HKD'), 1200);
	const shop = parseReceipt('TUDO R$1 E MAIS\nArroz R$ 20,00', receiptNow, 'pt', 'BRL');
	assert.equal(shop.merchant, 'TUDO R$1 E MAIS');
});

test('the month comes first on receipts from the United States only', () => {
	const date = (text: string, currency: string) =>
		parseReceipt(
			`Milk 2.00\n${text}`,
			new Date('2026-12-28T12:00:00Z'),
			'en',
			currency,
		).date?.slice(0, 10);
	assert.equal(date('11/12/2026', 'USD'), '2026-11-12');
	assert.equal(date('12/25/26', 'USD'), '2026-12-25');
	assert.equal(date('05.11.2026', 'USD'), '2026-11-05');
	assert.equal(date('11/12/2026', 'GBP'), '2026-12-11');
	assert.equal(date('12/25/2026', 'GBP'), undefined);
});
