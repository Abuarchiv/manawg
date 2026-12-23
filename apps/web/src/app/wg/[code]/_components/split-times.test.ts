import assert from 'node:assert/strict';
import test from 'node:test';
import { splitTimes } from './split-times';

test('marks one time of day and leaves other numbers alone', () => {
	const marked = (text: string) => splitTimes(text)[1];
	assert.equal(marked('Wer ist Samstag da? Zwischen 10 und 14 Uhr.'), 'Zwischen 10 und 14 Uhr');
	assert.equal(
		marked('Am Mittwoch wird von 9 bis 11 Uhr das Wasser abgestellt.'),
		'von 9 bis 11 Uhr',
	);
	assert.equal(marked('Dinner at 7.30 pm, bring wine'), 'at 7.30 pm');
	assert.equal(marked('Frau Kaya im 2. Stock'), undefined);
	assert.equal(marked('Wir brauchen 10 Eier und 2 Hosen'), undefined);
	assert.equal(splitTimes('Um 8 Uhr oder um 9 Uhr?').join(''), 'Um 8 Uhr oder um 9 Uhr?');
});
