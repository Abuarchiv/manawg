import assert from 'node:assert/strict';
import test from 'node:test';

const { dateTimeFormat, decimalSeparator, groupsBySpace, numberFormat, shortWeekday } =
	await import('./intl');
const { LOCALES } = await import('./locale');

test('de-DE formats like the existing call sites', () => {
	const euro = { style: 'currency', currency: 'EUR' } as const;
	assert.equal(numberFormat('de', euro).format(1284.5), '1.284,50 €');
	const date = new Date('2026-03-03T12:00:00Z');
	const options = {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		timeZone: 'Europe/Berlin',
	} as const;
	assert.equal(dateTimeFormat('de', options).format(date), '03.03.2026');
});

test('en-GB puts the euro sign first with a point decimal', () => {
	const euro = { style: 'currency', currency: 'EUR' } as const;
	assert.equal(numberFormat('en', euro).format(12.5), '€12.50');
	assert.equal(numberFormat('en', euro).format(1284.5), '€1,284.50');
});

test('en-GB dates are day-month and 24-hour', () => {
	const date = new Date('2026-03-03T14:05:00Z');
	const options = {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'Europe/Berlin',
	} as const;
	assert.equal(dateTimeFormat('en', options).format(date), '3 March 2026');
	assert.equal(
		dateTimeFormat('en', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(
			date,
		),
		'15:05',
	);
});

test('formatters are memoized per locale and options', () => {
	assert.equal(numberFormat('en', { style: 'percent' }), numberFormat('en', { style: 'percent' }));
	assert.notEqual(
		numberFormat('en', { style: 'percent' }),
		numberFormat('de', { style: 'percent' }),
	);
	assert.equal(dateTimeFormat('de'), dateTimeFormat('de'));
});

test('decimalSeparator is the mark Intl writes for the locale', () => {
	assert.equal(decimalSeparator('en'), '.');
	assert.equal(decimalSeparator('de'), ',');
	assert.equal(decimalSeparator('es'), ',');
});

test('number marks need no formatToParts, which Hermes lacks on iOS', () => {
	const expected = LOCALES.map((locale) => [decimalSeparator(locale), groupsBySpace(locale)]);
	const { formatToParts } = Intl.NumberFormat.prototype;
	// @ts-expect-error: removed the way the native app's engine leaves it out.
	delete Intl.NumberFormat.prototype.formatToParts;
	try {
		const actual = LOCALES.map((locale) => [decimalSeparator(locale), groupsBySpace(locale)]);
		assert.deepEqual(actual, expected);
	} finally {
		Intl.NumberFormat.prototype.formatToParts = formatToParts;
	}
});

test('shortWeekday stays narrow where Intl spells the day out', () => {
	const week = Array.from(
		{ length: 7 },
		(_, index) => new Date(Date.UTC(2026, 11, 28 + index, 12)),
	);
	assert.deepEqual(
		week.map((day) => shortWeekday(day, 'pt', 'Europe/Berlin')),
		['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'],
	);
	// Polish "niedz." keeps its own length.
	assert.equal(shortWeekday(new Date(Date.UTC(2027, 0, 3, 12)), 'pl', 'Europe/Berlin'), 'niedz');
});
