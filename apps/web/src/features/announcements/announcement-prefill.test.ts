import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAnnouncementPrefill } from './announcement-prefill';

test('recognises the amount with € / EUR / Euro after or € before the number', () => {
	const cases: [string, string | null, string][] = [
		['Internet kostet 35 Euro im Monat', '35', 'Internet kostet im Monat'],
		['Putzmittel 5 euro', '5', 'Putzmittel'],
		['Strom € 35,50', '35,50', 'Strom'],
		['Pizza 35 EUR.', '35', 'Pizza'],
		['Miete 1.234,50 €', '1234,50', 'Miete'],
		['Nebenkosten 1.200 Euro', '1200', 'Nebenkosten'],
		['Pizza 12,5 EUR', '12,5', 'Pizza'],
		['Bier 35€', '35', 'Bier'],
	];
	for (const [input, amountStr, title] of cases) {
		assert.deepEqual(buildAnnouncementPrefill(input, 'EUR', 'de'), { title, amountStr }, input);
	}
});

test('currency words of every language count, whatever the interface says', () => {
	assert.equal(buildAnnouncementPrefill('Pay 35 euros', 'EUR', 'de').amountStr, '35');
});

test('does not mistake other words or numbers for an amount', () => {
	assert.equal(buildAnnouncementPrefill('Das ist 5 europäisch', 'EUR', 'de').amountStr, null);
	assert.equal(buildAnnouncementPrefill('Zimmer 12 Uhr', 'EUR', 'de').amountStr, null);
});

test('a grouping that starts with zero is not an amount', () => {
	assert.equal(buildAnnouncementPrefill('Fee 0,001 EUR', 'EUR', 'en').amountStr, null);
	assert.equal(buildAnnouncementPrefill('Fee 0.500 EUR', 'EUR', 'de').amountStr, null);
});

test('reads English amounts with comma grouping and a decimal point', () => {
	const cases: [string, string | null, string][] = [
		['Internet bill €1,234.50 this month', '1234.50', 'Internet bill this month'],
		['Rent is €1,200', '1200', 'Rent is'],
		['Lamp 12.50 EUR', '12.50', 'Lamp'],
		['Pay 35 euros', '35', 'Pay'],
		['Pay 35 Euros.', '35', 'Pay'],
		['1,234.50 EUR rent', '1234.50', 'rent'],
		['Pizza 35 EUR.', '35', 'Pizza'],
	];
	for (const [input, amountStr, title] of cases) {
		assert.deepEqual(buildAnnouncementPrefill(input, 'EUR', 'en'), { title, amountStr }, input);
	}
});

test('reads both decimal marks when two digits follow and writes the one of the interface', () => {
	const cases: ['de' | 'en' | 'es', string, string][] = [
		['en', 'Pizza 12,50 euro', '12.50'],
		['en', 'Rent 1.234,50 €', '1234.50'],
		['de', 'Pizza 12.50 euro', '12,50'],
		['de', 'Rent €1,234.50', '1234,50'],
		['es', 'Pizza 12.50 €', '12,50'],
	];
	for (const [locale, input, amountStr] of cases) {
		assert.equal(buildAnnouncementPrefill(input, 'EUR', locale).amountStr, amountStr, input);
	}
	assert.equal(buildAnnouncementPrefill('Lamp 12,5 EUR', 'EUR', 'en').amountStr, null);
});

test('brackets and slashes bound an amount and leave no remnants in the title', () => {
	const cases: [string, string, string][] = [
		['Pizza (25€)', '25', 'Pizza'],
		['Pizza kostet ca. 12€/Person', '12', 'Pizza kostet ca.'],
		['Pizza: 25€', '25', 'Pizza'],
		['25€: Pizza', '25', 'Pizza'],
		['Pizza - 25 €, lecker', '25', 'Pizza - lecker'],
		['Pizza (Salami, 25€)', '25', 'Pizza (Salami)'],
	];
	for (const [input, amountStr, title] of cases) {
		assert.deepEqual(buildAnnouncementPrefill(input, 'EUR', 'de'), { title, amountStr }, input);
	}
	assert.equal(buildAnnouncementPrefill('Nimm 1/2 € Münze', 'EUR', 'de').amountStr, null);
});

test('takes the amount that is called the total, in any language', () => {
	const cases: [string, string][] = [
		['20€ pro Person, insgesamt 60€', '60'],
		['20€ pro Person, 60€ insgesamt', '60'],
		['20 € each, total: € 60', '60'],
		['20€ cada uno, total a pagar 60€', '60'],
		['20€ Pizza, 8€ Bier', '20'],
	];
	for (const [input, amountStr] of cases) {
		assert.equal(buildAnnouncementPrefill(input, 'EUR', 'de').amountStr, amountStr, input);
	}
});

test('a total word behind an amount does not label the next one', () => {
	const cases: ['de' | 'en', string, string][] = [
		['de', '60€ insgesamt, 20€ pro Person', '60'],
		['en', '60€ total, 20€ each', '60'],
		['de', '60€ gesamt. Jeder 20€', '60'],
		['de', 'Miete 600€ total 3 Leute 200€ jeder', '600'],
		['de', 'Putzmittel 9€ insgesamt, Müllbeutel 3€', '9'],
		['de', '20€ pro Person insgesamt 60€', '60'],
		['de', '20€ pro Person, insgesamt ca. 60€', '60'],
		['en', '20€ each, 60€ in total', '60'],
	];
	for (const [locale, input, amountStr] of cases) {
		assert.equal(buildAnnouncementPrefill(input, 'EUR', locale).amountStr, amountStr, input);
	}
});

test('leaves smileys alone and removes a spaced per-unit suffix with the price', () => {
	const cases: [string, string][] = [
		['Pizza :) 25€', 'Pizza :)'],
		['Kostet 25€ :)', 'Kostet :)'],
		['Kostet 25€ :( schade', 'Kostet :( schade'],
		['Pizza (25 € / Person)', 'Pizza'],
		['Pizza 12€ / Person', 'Pizza'],
		['Essen (20€ p.P.)', 'Essen (p.P.)'],
	];
	for (const [input, title] of cases) {
		assert.equal(buildAnnouncementPrefill(input, 'EUR', 'de').title, title, input);
	}
});

test('reads a space between well-formed thousands groups', () => {
	for (const space of [' ', '\u00A0', '\u202F']) {
		const text = `Strom 1${space}234,50 €`;
		assert.deepEqual(
			buildAnnouncementPrefill(text, 'EUR', 'de'),
			{ title: 'Strom', amountStr: '1234,50' },
			JSON.stringify(text),
		);
	}
	assert.equal(buildAnnouncementPrefill('Prąd 1 234,50 zł', 'PLN', 'pl').amountStr, '1234,50');
	assert.equal(buildAnnouncementPrefill('Loyer € 1 234,50', 'EUR', 'fr').amountStr, '1234,50');
	assert.equal(buildAnnouncementPrefill('Zimmer 2 3,50 €', 'EUR', 'de').amountStr, '3,50');
	// A well-formed group is one number, even where a count may have been meant.
	assert.equal(buildAnnouncementPrefill('Zimmer 2 150,00 €', 'EUR', 'de').amountStr, '2150,00');
	assert.equal(buildAnnouncementPrefill('Nr 12345 678,00 €', 'EUR', 'de').amountStr, '678,00');
});

test('reads the currency of the flat: no decimals, three decimals and no other sign', () => {
	const cases: [string, string, 'de' | 'en', string | null][] = [
		['Pizza ¥1,280', 'JPY', 'en', '1280'],
		['Pizza 1.280 JPY', 'JPY', 'de', '1280'],
		['Pizza 1280¥', 'JPY', 'de', '1280'],
		['Pizza ¥12,50', 'JPY', 'de', null],
		['Pizza 12 €', 'JPY', 'de', null],
		['Pizza 3.250 KWD', 'KWD', 'en', '3.250'],
		['Pizza 3,250 KWD', 'KWD', 'de', '3,250'],
		['Miete CHF 1200.50', 'CHF', 'de', '1200,50'],
		['Miete 1200 €', 'CHF', 'de', null],
		['Pizza US$ 12', 'EUR', 'en', null],
		['Pizza 240 TL', 'EUR', 'de', null],
	];
	for (const [input, currency, locale, amountStr] of cases) {
		assert.equal(buildAnnouncementPrefill(input, currency, locale).amountStr, amountStr, input);
	}
});
