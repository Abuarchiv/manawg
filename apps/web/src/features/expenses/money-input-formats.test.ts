import assert from 'node:assert/strict';
import test from 'node:test';

const { parseAmount } = await import('../../core/utils/amount');
const { parseSplitwiseCsv } = await import('./import-parsers');

test('parseAmount accepts pasted euro formats and rejects ambiguous ones', () => {
	const ok = {
		'1.234,50': 123450,
		1234.5: 123450,
		'12,': 1200,
		'1 234,50': 123450,
		'1 234,50': 123450,
		'1234,50 €': 123450,
		'€1234,5': 123450,
		'12,50 EUR': 1250,
		',5': 50,
		'.5': 50,
		'999.999,99': 99999999,
	};
	for (const [raw, cents] of Object.entries(ok)) {
		assert.equal(parseAmount(raw, 'EUR', 'de'), cents, raw);
	}
	for (const raw of ['-5', '1 2', '12,345', '1,234', 'abc', '', '€', '1e3']) {
		assert.equal(parseAmount(raw, 'EUR', 'de'), null, raw);
	}
});

test('parseSplitwiseCsv reads decimal commas as euros, not as thousands', () => {
	const total = (amount: string) =>
		parseSplitwiseCsv(
			`Datum;Beschreibung;Kosten;Währung;Anna;Bob\n2026-01-15;X;"${amount}";EUR;"${amount}";"-1"\n`,
			'EUR',
		)[0]?.amountCents;
	assert.equal(total('12,5'), 1250);
	assert.equal(total('0,5'), 50);
	assert.equal(total('12,50'), 1250);
	assert.equal(total('1.234,50'), 123450);
	assert.equal(total('1,234.50'), 123450);
	assert.equal(total('1.234'), 123400);
	assert.equal(total('1,234'), 123400);
	assert.equal(total('€ 1 234,50'), 123450);
	// Sub-cent digits are rejected instead of being rounded away silently.
	assert.equal(total('12,345.678'), undefined);
});
