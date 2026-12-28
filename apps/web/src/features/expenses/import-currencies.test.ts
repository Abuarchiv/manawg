import assert from 'node:assert/strict';
import test from 'node:test';
import type { RejectedRow } from './import-types';

const { parseAmountToCents } = await import('./import-amounts');
const { parseSettleUpCsv, parseSplitwiseCsv, parseTricountCsv } = await import('./import-parsers');

test('an imported amount counts the smallest unit of its own currency', () => {
	assert.equal(parseAmountToCents('1000.00', 'JPY'), 1000);
	assert.equal(parseAmountToCents('1,000', 'JPY'), 1000);
	assert.equal(parseAmountToCents('1000.50', 'JPY'), null);
	assert.equal(parseAmountToCents('1.250', 'KWD'), 1250);
	assert.equal(parseAmountToCents('1,234.500', 'KWD'), 1_234_500);
	// A thousand times apart depending on who wrote the file.
	assert.equal(parseAmountToCents('12,500', 'KWD'), null);
	assert.equal(parseAmountToCents('CHF 12.50', 'CHF'), 1250);
	assert.equal(parseAmountToCents('12.50 €', 'CHF'), null);
});

test('rows of a mixed file keep their currency, rows without one take the flat currency', () => {
	const rejected: RejectedRow[] = [];
	const rows = parseSplitwiseCsv(
		[
			'Date,Description,Category,Cost,Currency,Anna,Ben',
			'2026-01-15,Rent,Home,30.00,EUR,15.00,-15.00',
			'2026-01-16,Ramen,Food,1000.00,JPY,500.00,-500.00',
			'2026-01-17,Payment,Payment,20.00,CHF,20.00,-20.00',
			'2026-01-18,Taxi,Travel,8.00,,4.00,-4.00',
		].join('\n'),
		'KWD',
		rejected,
	);
	assert.deepEqual(rejected, []);
	assert.deepEqual(
		rows.map((row) => [row.currency, row.amountCents, row.splits.map((s) => s.amountCents)]),
		[
			['EUR', 3000, [1500, 1500]],
			['JPY', 1000, [500, 500]],
			['CHF', 2000, [2000]],
			['KWD', 8000, [4000, 4000]],
		],
	);
});

test('shares written with decimals of a currency that has none still split the whole amount', () => {
	const [splitwise] = parseSplitwiseCsv(
		'Date,Description,Cost,Currency,A,B,C\n2026-01-15,Gas,1000.00,JPY,666.67,-333.33,-333.34',
		'EUR',
	);
	const [tricount] = parseTricountCsv(
		'Title,Amount (JPY),Date,Paid by,Impacted to A,Impacted to B,Impacted to C\nGas,1000,2026-01-15,A,333.34,333.33,333.33',
		'EUR',
	);
	const [settleUp] = parseSettleUpCsv(
		'Who paid,Amount,Currency,For whom,Split amounts,Date & time\nA,1000,JPY,A;B;C,333.34;333.33;333.33,2026-01-15',
		'EUR',
	);
	for (const row of [splitwise, tricount, settleUp]) {
		assert.equal(row?.currency, 'JPY');
		assert.equal(row?.amountCents, 1000);
		assert.deepEqual(row?.splits.map((s) => s.amountCents).sort(), [333, 333, 334]);
	}
});
