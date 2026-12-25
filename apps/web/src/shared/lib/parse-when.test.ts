import assert from 'node:assert/strict';
import test from 'node:test';
import type { Locale } from '@/shared/i18n/locale';
import { parseWhen } from './parse-when';

// A Monday.
const now = new Date(2026, 11, 28, 10);

function check(cases: readonly (readonly [string, Locale, string | null])[]) {
	for (const [text, locale, expected] of cases) {
		const found = parseWhen(text, now, locale);
		assert.equal(found && [found.day, found.time].filter(Boolean).join(' '), expected, text);
	}
}

test('reads the verified examples', () => {
	check([
		['morgen 19 Uhr Plenum', 'de', '2026-12-29 19:00'],
		['Party am 3.1. um 19 Uhr', 'de', '2027-01-03 19:00'],
		['Am 5. Januar', 'de', '2027-01-05'],
		['tomorrow 7pm', 'de', '2026-12-29 19:00'],
		['Fr. 19 Uhr', 'de', '2027-01-01 19:00'],
		['Guten Morgen! Am Samstag Party', 'de', '2027-01-02'],
		['por la mañana el viernes', 'es', '2027-01-01'],
		['Neue Lampe im Flur', 'de', null],
	]);
});

test('reads dates as numbers and with month names', () => {
	check([
		['on 3 January', 'en', '2027-01-03'],
		['January 3rd, dinner', 'de', '2027-01-03'],
		['el 5 de enero', 'es', '2027-01-05'],
		['bis 31.12.', 'de', '2026-12-31'],
		['am 3.1.2028', 'de', '2028-01-03'],
		['cena 6/1', 'es', '2027-01-06'],
		['Samstag, 3. März', 'de', '2027-03-03'],
		['1,5 l Saft und 1/2 kg Hack, 24/7 offen', 'de', null],
		['31.02. und 1.5 l', 'de', null],
	]);
});

test('reads weekdays and relative days as whole words only', () => {
	check([
		['Cumartesi Sonnabend grillen', 'de', '2027-01-02'],
		['Fri 7pm', 'de', '2027-01-01 19:00'],
		['Sa 19 Uhr', 'en', '2027-01-02 19:00'],
		['Samstagabend Kino', 'de', '2027-01-02'],
		['Montag WG-Abend', 'de', '2027-01-04'],
		['I think so. Party on Thursday', 'en', '2026-12-31'],
		['Morgens bitte lüften, ab Freitag', 'de', '2027-01-01'],
		['UBERMORGEN Putztag', 'de', '2026-12-30'],
		['day after tomorrow', 'de', '2026-12-30'],
		['pasado mañana', 'de', '2026-12-30'],
		['Sonntagsbraten', 'de', null],
		['Guten Morgen zusammen', 'de', null],
	]);
});

test('reads times in the usual notations', () => {
	check([
		['heute 19:30', 'de', '2026-12-28 19:30'],
		['heute 19.30 Uhr', 'de', '2026-12-28 19:30'],
		['today 7:15 pm', 'en', '2026-12-28 19:15'],
		['today 12am', 'en', '2026-12-28 00:00'],
		['hoy 19h', 'es', '2026-12-28 19:00'],
		['hoy 19h30', 'es', '2026-12-28 19:30'],
		['hoy a las 20', 'es', '2026-12-28 20:00'],
		['Plenum um 19', 'de', '2026-12-28 19:00'],
		['morgen um 8 am Bahnhof', 'de', '2026-12-29 08:00'],
		['morgen 5 am Start', 'de', '2026-12-29'],
		['morgen um 20 Euro wetten', 'de', '2026-12-29'],
		['morgen ab 3 Personen', 'de', '2026-12-29'],
		['morgen 2h putzen', 'de', '2026-12-29'],
		['morgen 25:00', 'de', '2026-12-29'],
	]);
});

test('points at the words it read', () => {
	const text = 'Große Sause: übermorgen!';
	const found = parseWhen(text, now, 'de');
	assert.equal(found && text.slice(...found.range), 'übermorgen');
});
