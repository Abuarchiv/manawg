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
		['2/3 der Miete', 'de', null],
		['31.02. und 1.5 l', 'de', null],
	]);
});

test('reads weekdays and relative days as whole words only', () => {
	check([
		['Cumartesi Sonnabend grillen', 'de', '2027-01-02'],
		['Fri 7pm', 'de', '2027-01-01 19:00'],
		['Sa 19 Uhr', 'en', '2027-01-02 19:00'],
		['Samstagabend Kino', 'de', '2027-01-02'],
		['Sonntagfrüh joggen', 'de', '2027-01-03'],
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

test('takes a dotted abbreviation as a day only before a number', () => {
	check([
		['Machen wir so. Morgen 19 Uhr', 'de', '2026-12-29 19:00'],
		['I think so. Party tomorrow', 'en', '2026-12-29'],
		['Das sehe ich auch so.', 'de', null],
		['what should we do.', 'en', null],
		['We sat in the sun.', 'en', null],
		['nos vemos en el mar.', 'es', null],
		['Machen wir so. Ab jetzt ohne mich', 'de', null],
		['Fr., ab 19 Uhr', 'de', '2027-01-01 19:00'],
		['Sat. at 7pm', 'en', '2027-01-02 19:00'],
	]);
});

test('reads distances in days as Intl words them', () => {
	check([
		['Plenum in 3 Tagen', 'de', '2026-12-31'],
		['in 7 Tagen', 'en', '2027-01-04'],
		['party in 3 days', 'de', '2026-12-31'],
		['cena dentro de 3 días', 'es', '2026-12-31'],
		['in two days', 'en', null],
		['party in 2 days', 'en', '2026-12-30'],
		['Plenum in 2 Tagen', 'de', '2026-12-30'],
	]);
});

test('reads repeating weekdays', () => {
	check([
		['Samstags ist Putztag', 'de', '2027-01-02'],
		['Fridays we cook', 'en', '2027-01-01'],
		['Los sábados limpiamos', 'es', '2027-01-02'],
		['los domingos brunch', 'es', '2027-01-03'],
		['Freitagabends Kino', 'de', '2027-01-01'],
		['samstagmorgens joggen', 'de', '2027-01-02'],
	]);
});

test('takes "may" as the month only with a capital', () => {
	check([
		['may 3 people join?', 'en', null],
		['only 2 may come', 'en', null],
		['dinner on 3 May', 'en', '2027-05-03'],
		['May 3rd', 'en', '2027-05-03'],
		['score 2/3', 'en', null],
	]);
});

test('takes the start of a time range', () => {
	check([
		['heute 19-21 Uhr Plenum', 'de', '2026-12-28 19:00'],
		['heute 19 – 21 Uhr', 'de', '2026-12-28 19:00'],
		['today 7-9pm', 'en', '2026-12-28 19:00'],
		['today 11-1pm', 'en', '2026-12-28 11:00'],
	]);
});

test('takes the start of a range written in words', () => {
	check([
		['heute von 19 bis 21 Uhr Plenum', 'de', '2026-12-28 19:00'],
		['heute zwischen 18 und 20 Uhr', 'de', '2026-12-28 18:00'],
		['heute von 19.30 bis 21 Uhr', 'de', '2026-12-28 19:30'],
		['today from 6 to 8pm', 'en', '2026-12-28 18:00'],
		['today from 7 to 9pm', 'en', '2026-12-28 19:00'],
		['today between 6 and 8pm', 'en', '2026-12-28 18:00'],
		['today 11 until 1pm', 'en', '2026-12-28 11:00'],
		['hoy de 19 a 21 h', 'es', '2026-12-28 19:00'],
		['hoy entre 19 y 21 h', 'es', '2026-12-28 19:00'],
		['heute 19.30 und 21 Uhr', 'de', '2026-12-28 21:00'],
	]);
});

test('reads minutes after the hour word and dotted after "um"', () => {
	check([
		['heute 19 Uhr 30', 'de', '2026-12-28 19:30'],
		['heute um 18.30', 'de', '2026-12-28 18:30'],
		['heute 19 Uhr 30 Euro mitbringen', 'de', '2026-12-28 19:00'],
		['morgen 2h 30 putzen', 'de', '2026-12-29'],
		['ab 10.12. bin ich weg', 'de', '2027-12-10'],
		['morgen um 18.30 Euro', 'de', '2026-12-29'],
	]);
});

test('reads an hour in the afternoon or evening on the 24-hour clock', () => {
	check([
		['morgen abend um 8', 'de', '2026-12-29 20:00'],
		['heute um 8 Uhr abends', 'de', '2026-12-28 20:00'],
		['Samstagabend Kino um 8', 'de', '2027-01-02 20:00'],
		['morgen Nachmittag, um 7:30', 'de', '2026-12-29 19:30'],
		['at 7 tonight', 'en', '2026-12-28 19:00'],
		['7 o’clock tonight', 'de', '2026-12-28 19:00'],
		['tomorrow at 8 in the evening', 'en', '2026-12-29 20:00'],
		['hoy a las 7 de la tarde', 'es', '2026-12-28 19:00'],
		['el sábado a las 9 de la noche', 'es', '2027-01-02 21:00'],
		['morgen abend um 20 Uhr', 'de', '2026-12-29 20:00'],
		['tonight 7am flight', 'en', '2026-12-28 07:00'],
		['morgen abend ab 08:00', 'de', '2026-12-29 08:00'],
	]);
});

test('leaves the hour alone when the evening is not about it', () => {
	check([
		['Guten Abend, morgen um 9 Uhr kommt der Handwerker', 'de', '2026-12-29 09:00'],
		['Good evening! Tomorrow at 9', 'en', '2026-12-29 09:00'],
		['morgen um 11 Brunch und abends Kino', 'de', '2026-12-29 11:00'],
		['Abends bitte lüften. Morgen um 8 Uhr Handwerker', 'de', '2026-12-29 08:00'],
		['heute abend 2h kochen', 'de', '2026-12-28'],
	]);
});

test('reads a small hour in the afternoon or evening', () => {
	check([
		['heute Abend um 6', 'de', '2026-12-28 18:00'],
		['morgen Nachmittag um 3', 'de', '2026-12-29 15:00'],
		['Freitagabend um 6 Grillen', 'de', '2027-01-01 18:00'],
		['tonight at 6', 'en', '2026-12-28 18:00'],
		['this evening at 6', 'en', '2026-12-28 18:00'],
		['El sábado por la tarde a las 5', 'es', '2027-01-02 17:00'],
		['hoy a las 6 de la tarde', 'es', '2026-12-28 18:00'],
		['mañana a la 1 de la tarde', 'es', '2026-12-29 13:00'],
		['heute abend 2h kochen', 'de', '2026-12-28'],
	]);
});

test('reads late hours at night as evening and small ones as they are', () => {
	check([
		['Friday night drinks at 9', 'en', '2027-01-01 21:00'],
		['Friday night at 9', 'en', '2027-01-01 21:00'],
		['heute Nacht um 11', 'de', '2026-12-28 23:00'],
		['heute Nacht um 1', 'de', '2026-12-28 01:00'],
		['Samstagnacht um 10', 'de', '2027-01-02 22:00'],
		['hoy a las 9 de la noche', 'es', '2026-12-28 21:00'],
		['esta noche a la 1', 'es', '2026-12-28 01:00'],
		['Good night! Tomorrow at 9', 'en', '2026-12-29 09:00'],
		['Gute Nacht, morgen um 9', 'de', '2026-12-29 09:00'],
	]);
});

test('reads the evening behind the day word', () => {
	check([
		['Meet 6:30 tomorrow evening', 'en', '2026-12-29 18:30'],
		['um 8 morgen abend', 'de', '2026-12-29 20:00'],
		['at 9 Friday night', 'en', '2027-01-01 21:00'],
		['morgen um 11 Brunch abends Kino', 'de', '2026-12-29 11:00'],
	]);
});

test('takes a short weekday without a dot right before a time', () => {
	check([
		['Party on Sat 8pm', 'en', '2027-01-02 20:00'],
		['Sun at 11:00 brunch', 'en', '2027-01-03 11:00'],
		['Treffen am Di, 19h', 'de', '2026-12-29 19:00'],
		['Wer kommt Mi 19:30', 'de', '2026-12-30 19:30'],
		['Am Do, 19 Uhr', 'de', '2026-12-31 19:00'],
		['we sat 8pm to midnight', 'en', '2026-12-28 20:00'],
		['Sat 3 of us down', 'en', null],
		['Do 3 Leute reichen?', 'de', null],
	]);
});

test('reads "horas" without a clock cue as a duration', () => {
	check([
		['limpiar 8 horas', 'es', null],
		['Tardamos 10 horas en limpiar', 'es', null],
		['hoy a las 20 horas', 'es', '2026-12-28 20:00'],
		['hoy 20:00 horas', 'es', '2026-12-28 20:00'],
		['hoy de 19 a 21 horas', 'es', '2026-12-28 19:00'],
	]);
});

test('points at the words it read', () => {
	const text = 'Große Sause: übermorgen!';
	const found = parseWhen(text, now, 'de');
	assert.equal(found && text.slice(...found.range), 'übermorgen');
});

test('does not take a sentence-final word as a weekday before a number', () => {
	check([
		['Machen wir so. Ab 19 Uhr bin ich da', 'de', '2026-12-28 19:00'],
		['Mach ich so. Um 8 bin ich weg', 'de', '2026-12-28 08:00'],
		['Ich seh das auch so. 2 Kisten fehlen noch', 'de', null],
		['That is what we do. At 7 we eat', 'en', '2026-12-28 07:00'],
		['We sat. At 8pm we left', 'en', '2026-12-28 20:00'],
		['Vamos al mar. A las 8 salimos', 'es', '2026-12-28 08:00'],
		['Ich seh das so. So. 19 Uhr Plenum', 'de', '2027-01-03 19:00'],
	]);
});

test('gives no time for 12 at night or in the evening', () => {
	check([
		['Freitag um 12 Uhr nachts', 'de', '2027-01-01'],
		['heute Abend um 12 Uhr', 'de', '2026-12-28'],
		['Silvester um 12 nachts', 'de', null],
		['tonight at 12', 'en', '2026-12-28'],
		['a las 12 de la noche el viernes', 'es', '2027-01-01'],
		['morgen um 12 Uhr', 'de', '2026-12-29 12:00'],
		['tonight 12am', 'en', '2026-12-28 00:00'],
	]);
});

test('takes a number before a counted noun as no hour', () => {
	check([
		['um 15 Prozent teurer', 'de', null],
		['um 10 Minuten verschoben', 'de', null],
		['um 20 Tage verschoben', 'de', null],
		['ab 10 Leute', 'de', null],
		['from 10 people on', 'en', null],
		['at 20 percent off', 'en', null],
		['a las 10 personas', 'es', null],
	]);
});

test('does not take an hour or a verb as a day of a month', () => {
	check([
		['mar. 19 h', 'es', '2026-12-29 19:00'],
		['Mar. 19 h cena', 'es', '2026-12-29 19:00'],
		['We march 3 miles', 'en', null],
		['Let us march 5 times', 'en', null],
		['March 3rd', 'en', '2027-03-03'],
	]);
});

test('keeps the evening of one day away from the hour of another', () => {
	check([
		['Heute Abend Kino, morgen um 8 Handwerker', 'de', '2026-12-28 08:00'],
		['Heute Abend Pizza, morgen um 9 putzen', 'de', '2026-12-28 09:00'],
		['Freitagabend Party, Samstag um 10 aufräumen', 'de', '2027-01-01 10:00'],
		['Movie tonight, tomorrow at 9 plumber', 'en', '2026-12-28 09:00'],
		['Cena esta noche, mañana a las 9 limpieza', 'es', '2026-12-29 09:00'],
		['Heute Abend, Kino um 8', 'de', '2026-12-28 20:00'],
	]);
});

test('takes a number of hours, years, degrees or dollars as no hour', () => {
	check([
		['um 1 Stunde verschoben', 'de', null],
		['um 10 Stunden verschoben', 'de', null],
		['ab 10 Jahre', 'de', null],
		['ab 18 Jahren', 'de', null],
		['ab 8 Monate', 'de', null],
		['ab 8 Monaten', 'de', null],
		['um 10 Grad wärmer', 'de', null],
		['from 8 hours on', 'en', null],
		['from 18 years', 'en', null],
		['from 8 months on', 'en', null],
		['at 20 degrees', 'en', null],
		['at 10 dollars', 'en', null],
		['a las 10 años', 'es', null],
		['a las 8 meses', 'es', null],
		['a las 20 grados', 'es', null],
		['today at 8, two hours of cleaning', 'en', '2026-12-28 08:00'],
	]);
});

test('takes "Mié" before a time as Wednesday', () => {
	check([['Mié 21h peli', 'es', '2026-12-30 21:00']]);
});

test('reads spoken half and quarter hours', () => {
	check([
		['heute um halb 8', 'de', '2026-12-28 07:30'],
		['heute halb 8 abends', 'de', '2026-12-28 19:30'],
		['heute abend um halb 8', 'de', '2026-12-28 19:30'],
		['heute viertel nach 7 Uhr', 'de', '2026-12-28 07:15'],
		['heute viertel vor 8', 'de', '2026-12-28 07:45'],
		['heute halb 8 bis 9 Uhr abends', 'de', '2026-12-28 19:30'],
		['hoy a las 8 y media', 'es', '2026-12-28 08:30'],
		['hoy a las 8 y cuarto', 'es', '2026-12-28 08:15'],
		['hoy a las 8 menos cuarto de la tarde', 'es', '2026-12-28 19:45'],
		['hoy a las 10 y 30', 'es', '2026-12-28 10:30'],
		['today half past 7pm', 'en', '2026-12-28 19:30'],
		['today at quarter past 8', 'en', '2026-12-28 08:15'],
		['quarter to 8 tonight', 'en', '2026-12-28 19:45'],
	]);
});

test('gives no time where a spoken hour is ambiguous', () => {
	check([
		['heute um halb 3', 'de', '2026-12-28'],
		['heute viertel nach 3 Uhr', 'de', '2026-12-28'],
		['heute viertel 8 Uhr', 'de', '2026-12-28'],
		['heute dreiviertel 8 Uhr', 'de', '2026-12-28'],
		['today half 8pm', 'en', '2026-12-28'],
		['quarter to 1 tonight', 'en', '2026-12-28'],
		['halb 2 Liter Milch', 'de', null],
		['hoy a las 10 y 30 personas', 'es', '2026-12-28 10:00'],
	]);
});

test('reads a clear time behind "Viertel" or "half"', () => {
	check([
		['Flohmarkt im Viertel 14 Uhr', 'de', '2026-12-28 14:00'],
		['Kneipe im Viertel 20:00', 'de', '2026-12-28 20:00'],
		['Treffen im Viertel 19.30 Uhr', 'de', '2026-12-28 19:30'],
		['the other half 19:00', 'en', '2026-12-28 19:00'],
		['second half 20:45', 'en', '2026-12-28 20:45'],
	]);
});

test('joins two hours with "and" only after a between word', () => {
	check([
		['Tisch 3 und 18 Uhr', 'de', '2026-12-28 18:00'],
		['room 4 and 7pm dinner', 'en', '2026-12-28 19:00'],
		['hoy entre 19 y 21 h', 'es', '2026-12-28 19:00'],
	]);
});

test('reads a word range with a spelled-out evening', () => {
	check([
		['today from 6 to 8 in the evening', 'en', '2026-12-28 18:00'],
		['today from 7 to 9 in the evening', 'en', '2026-12-28 19:00'],
		['hoy de 5 a 7 de la tarde', 'es', '2026-12-28 17:00'],
		['heute von 6 bis 8 abends', 'de', '2026-12-28 18:00'],
		['today from 6 to 8 people tonight', 'en', '2026-12-28'],
		['today from 6 to 8', 'en', '2026-12-28'],
	]);
});

test('takes lowercase dotted Spanish weekdays inside a text', () => {
	check([
		['el vie. 21h', 'es', '2027-01-01 21:00'],
		['el lun. a las 7', 'es', '2027-01-04 07:00'],
		['cena el jue. 20h', 'es', '2026-12-31 20:00'],
		['nos vemos en el mar. 20h', 'es', '2026-12-28 20:00'],
	]);
});

test('takes no month before a number that counts something', () => {
	check([
		['Jan 2 Kisten Bier holen', 'de', null],
		['Jan 5 Euro', 'de', null],
		['January 3 people', 'en', null],
		['Jan 5, Kino', 'de', '2027-01-05'],
	]);
});

test('the interface language reads its own half hour', () => {
	check([
		['vandaag om half 8', 'nl', '2026-12-28 07:30'],
		['heute um halb 8', 'de', '2026-12-28 07:30'],
		['today half 8', 'en', '2026-12-28'],
		['today half 8', 'fr', '2026-12-28'],
		['today half 8', 'de', '2026-12-28'],
	]);
});

test('says whether the text names a day or only a time', () => {
	assert.equal(parseWhen('Kino 20 Uhr', now, 'de')?.dayNamed, false);
	assert.equal(parseWhen('morgen', now, 'de')?.dayNamed, true);
});
