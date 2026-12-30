import assert from 'node:assert/strict';
import test from 'node:test';
import { appointmentFromText } from '@/features/announcements/appointment-from-text';
import { EVENT_DESCRIPTION_MAX } from '@/shared/lib/limits';
import { appointmentEvent, splitAppointment, withAppointment } from './appointment';

test('an appointment survives the way through the text of a post', () => {
	for (const appointment of [
		{ day: '2026-12-27', time: '19:00' },
		{ day: '2026-12-27', time: '' },
	]) {
		const content = withAppointment('Filmabend\nBringt Decken mit', appointment);
		assert.deepEqual(splitAppointment(content), {
			text: 'Filmabend\nBringt Decken mit',
			appointment,
		});
	}
	assert.equal(withAppointment('Filmabend', null), 'Filmabend');
});

test('only a last line that is a real date counts as an appointment', () => {
	for (const content of [
		'Müll ist am 27.12.2026 dran',
		'Filmabend\n31.02.2026',
		'Filmabend\n27.12.2026, abends',
		'27.12.2026\nFilmabend',
	]) {
		assert.deepEqual(splitAppointment(content), { text: content, appointment: null });
	}
});

test('the calendar entry takes the first line as title and what follows as note', () => {
	const evening = { day: '2026-12-27', time: '19:00' };
	assert.deepEqual(appointmentEvent('Filmabend', evening), {
		title: 'Filmabend',
		allDay: false,
		startsAt: new Date('2026-12-27T19:00').toISOString(),
	});
	assert.deepEqual(appointmentEvent('Filmabend\nBringt Decken mit', { ...evening, time: '' }), {
		title: 'Filmabend',
		description: 'Bringt Decken mit',
		allDay: true,
		startsAt: '2026-12-27T00:00:00.000Z',
	});
});

test('a long line is named by its whole sentences and never says the same twice', () => {
	const whole = { day: '2026-12-31', time: '' };
	const name = 'Ich bin bis Donnerstag im Skiurlaub.';
	const rest = 'Meine Pakete bitte einfach in mein Zimmer stellen, die Tür ist offen.';
	assert.deepEqual(appointmentEvent(`${name} ${rest}`, whole), {
		title: name,
		description: rest,
		allDay: true,
		startsAt: '2026-12-31T00:00:00.000Z',
	});
	// No whole sentence to name it: cut, and in full in the note.
	const long = `Besuch von Prof. Müller, ${'der lange bleibt, '.repeat(5)}und Dr. Meier`;
	const cut = appointmentEvent(long, whole);
	assert.ok(cut.title.endsWith('…'));
	assert.equal(cut.description, long);
});

test('a long message is cut to what a calendar entry holds', () => {
	const whole = { day: '2026-12-27', time: '' };
	// The emoji sits on the cut and must not be halved.
	const text = `Plan\n${'x'.repeat(EVENT_DESCRIPTION_MAX - 2)}🎉${'y'.repeat(2000)}`;
	const { description = '' } = appointmentEvent(text, whole);
	assert.ok(description.length <= EVENT_DESCRIPTION_MAX);
	assert.ok(description.startsWith('xxx'));
	assert.ok(description.endsWith('x…'));
	assert.equal(description.isWellFormed(), true);
});

test('the day comes from the text', () => {
	// A Wednesday.
	const now = new Date(2026, 11, 23, 10);
	const cases = [
		['Wer hilft Samstag beim Umzug?', 'de', '2026-12-26'],
		['Morgen kommt der Techniker', 'de', '2026-12-24'],
		['Übermorgen Putztag', 'de', '2026-12-25'],
		['Nächsten Mittwoch WG-Abend', 'de', '2026-12-30'],
		['Heute Abend Pizza?', 'de', '2026-12-23'],
		['Movie night on Friday', 'en', '2026-12-25'],
		['Cena pasado mañana', 'es', '2026-12-25'],
		['Sonntagsbraten', 'de', '2026-12-23'],
		['Neue Lampe im Flur', 'de', '2026-12-23'],
	] as const;
	for (const [text, locale, day] of cases) {
		assert.deepEqual(appointmentFromText(text, now, locale), { day, time: '' }, text);
	}
	assert.deepEqual(appointmentFromText('Morgen 19 Uhr Plenum', now, 'de'), {
		day: '2026-12-24',
		time: '19:00',
	});
});
