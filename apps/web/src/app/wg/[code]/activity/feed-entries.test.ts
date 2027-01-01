import assert from 'node:assert/strict';
import test from 'node:test';
import type { ActivityItem } from '@/composition/activity';

const { serverRenderContext } = await import('@/core/i18n/render-context');
const { buildFeed, groupChanges, isShared, recentAndWeeks } = await import('./feed-entries');

const german = serverRenderContext('de', 'Europe/Berlin');
const jonas = { memberId: 'jonas', memberName: 'Jonas' };
const mina = { memberId: 'mina', memberName: 'Mina' };

function item(id: string, day: number, fields: Partial<ActivityItem>): ActivityItem {
	return {
		id,
		kind: 'expense',
		timestamp: `2026-12-${String(day).padStart(2, '0')}T12:00:00.000Z`,
		text: '',
		...jonas,
		...fields,
	} as ActivityItem;
}
const feed = (items: ActivityItem[], search?: string) =>
	buildFeed(items, items, 'jonas', german, search).flatMap((day) => day.entries);

const heating = '/pinboard#announcement-heating';
const edit = (id: string, fields: Partial<ActivityItem> = {}) =>
	item(id, 10, {
		kind: 'audit',
		change: 'edited',
		subject: 'Die Heizung wird nicht warm.',
		href: heating,
		...fields,
	});

test('changes of one person to one entry become one entry with counted steps in order', () => {
	const entries = feed([
		edit('g', { timestamp: '2026-12-10T12:09:00.000Z' }),
		edit('f'),
		edit('e', { change: 'reopened' }),
		edit('d'),
		edit('c'),
		edit('b', { change: 'resolved' }),
		edit('a'),
	]);
	assert.equal(entries.length, 1);
	assert.equal(entries[0]?.name, 'Die Heizung wird nicht warm.');
	assert.deepEqual(
		entries[0]?.steps?.map(({ text, count }) => [text, count]),
		[
			['Bearbeitet', 2],
			['Wieder geöffnet', 1],
			['Bearbeitet', 2],
			['Als geklärt markiert', 1],
			['Bearbeitet', 1],
		],
	);
	assert.equal(entries[0]?.steps?.[0]?.at, '2026-12-10T12:09:00.000Z');
});

test('only the same person and the same entry belong together', () => {
	const apart: Array<[string, ActivityItem, ActivityItem]> = [
		['another entry', edit('b'), edit('a', { href: '/pinboard#announcement-window' })],
		['another person', edit('b'), edit('a', mina)],
		['no link', edit('b', { href: '' }), edit('a', { href: '' })],
		['a link without an id', edit('b', { href: '/expenses' }), edit('a', { href: '/expenses' })],
		['nobody', edit('b', { memberId: null }), edit('a', { memberId: null })],
		['booked by the app', edit('b', { change: 'charged' }), edit('a', { change: 'charged' })],
	];
	for (const [why, newer, older] of apart)
		assert.equal(groupChanges([newer, older]).length, 2, why);
	// Something else in between ends the run.
	const other = edit('b', { href: '/chores?highlight=bath' });
	assert.equal(groupChanges([edit('c'), other, edit('a')]).length, 3);
	// The next day starts anew.
	const nextDay = edit('b', { timestamp: '2026-12-11T12:00:00.000Z' });
	assert.deepEqual(
		feed([nextDay, edit('a')]).map(({ steps }) => steps),
		[undefined, undefined],
	);
});

test('the same words without an entry count up, other words stay apart', () => {
	const row = (id: string, text: string, fields: Partial<ActivityItem> = {}) =>
		item(id, 10, { kind: 'audit', text, ...fields });
	const entries = feed([
		row('d', 'hat eine Einladung erstellt.'),
		row('c', 'hat eine Einladung erstellt.'),
		row('b', 'hat einen Beitrag entfernt.', { detail: 'Suche Leiter' }),
		row('a', 'hat einen Beitrag entfernt.', { detail: 'Suche Bohrer' }),
	]);
	assert.deepEqual(
		entries.map(({ text, steps }) => [text, steps?.map(({ count }) => count)]),
		[
			['hat eine Einladung erstellt.', [2]],
			['hat einen Beitrag entfernt.', undefined],
			['hat einen Beitrag entfernt.', undefined],
		],
	);
});

test('every new price stays a step of its own, and the entry costs the newest one', () => {
	const price = (id: string, amountCents: number, fields: Partial<ActivityItem> = {}) =>
		edit(id, { change: 'repriced', amountCents, href: '/expenses?highlight=pizza', ...fields });
	const [entry] = feed([
		price('d', 4400, { previousAmountCents: 5200 }),
		price('c', 5200, { previousAmountCents: 5000 }),
		// Written before the log kept the old price.
		price('b', 5000),
		price('a', 4860, { kind: 'expense', change: 'paid' }),
	]);
	assert.equal(entry?.item.amountCents, 4400);
	assert.deepEqual(
		entry?.steps?.map(({ text }) => text.replaceAll('\u00a0', ' ')),
		[
			'Von 52,00 € auf 44,00 €',
			'Von 50,00 € auf 52,00 €',
			'Betrag auf 50,00 € geändert',
			'Eingetragen',
		],
	);
});

test('what was taken out in a row is added up', () => {
	const take = (id: string, quantity?: number) =>
		edit(id, {
			change: 'used',
			subject: 'Klopapier',
			href: '/supplies?highlight=paper',
			...(quantity && { used: { quantity, unit: 'roll' } }),
		});
	const steps = (...items: ActivityItem[]) =>
		feed(items)[0]?.steps?.map(({ text, count }) => [text, count]);
	assert.equal(feed([take('b', 1), take('a', 2)])[0]?.text, 'hast 3 Rollen Klopapier entnommen.');
	assert.deepEqual(steps(take('b', 1), take('a', 2)), [['3 Rollen entnommen', 1]]);
	// A row that does not know how much leaves only the count.
	assert.deepEqual(steps(take('b'), take('a', 2)), [['Etwas entnommen', 2]]);
});

test('what is gone has no link, neither in its last row nor in the older ones', () => {
	const entries = feed([
		edit('d', { change: 'deleted' }),
		edit('c', mina),
		edit('b', { href: '/chores?highlight=bath' }),
	]);
	assert.deepEqual(
		entries.map(({ href }) => href),
		[undefined, undefined, '/chores?highlight=bath'],
	);
});

test('a search keeps whole entries and finds the words that stand on them', () => {
	const other = edit('x', { subject: 'Bad putzen', text: 'hat Bad putzen geändert.', href: '' });
	const items = [edit('c'), edit('b', { change: 'resolved' }), edit('a'), other];
	const found = (search: string) => feed(items, search).map(({ steps }) => steps?.length ?? 1);
	assert.deepEqual(found(' geklärt '), [3]);
	assert.deepEqual(found('pinnwand'), [3]);
	assert.deepEqual(found('bad PUTZEN'), [1]);
	assert.deepEqual(found('gelöscht'), []);
	assert.deepEqual(buildFeed(items, items, 'jonas', german, 'gelöscht'), []);
});

test('answers go below the post of their day and count only while they exist', () => {
	const post = item('post', 10, {
		kind: 'announcement',
		change: 'posted',
		text: 'Wer hat Zeit?',
		subject: 'Wer hat Zeit?',
		href: heating,
	});
	const answer = (id: string, day: number, fields: Partial<ActivityItem> = {}) =>
		item(id, day, {
			kind: 'audit',
			change: 'answered',
			subject: 'Wer hat Zeit?',
			postAuthor: { id: 'jonas', name: 'Jonas' },
			href: heating,
			...mina,
			...fields,
		});
	const items = [
		answer('later', 11),
		answer('gone', 10, { change: 'answerDeleted', text: 'hat eine Antwort entfernt.' }),
		answer('second', 10),
		answer('first', 10),
		post,
	];
	const entries = feed(items);
	assert.deepEqual(
		entries.map((entry) => entry.item.id),
		['later', 'gone', 'post'],
	);
	assert.deepEqual(entries.at(-1)?.answers, { count: 2, people: [{ id: 'mina', name: 'Mina' }] });
	assert.equal(entries[0]?.text, 'hat auf deinen Beitrag geantwortet.');
	assert.equal(entries[0]?.detail, 'Wer hat Zeit?');
	// The words of a post are never without their author, also when its own row is not loaded.
	assert.equal(
		feed([answer('later', 11, { postAuthor: { id: 'leo', name: 'Leo' } })])[0]?.text,
		'hat auf den Beitrag von Leo geantwortet.',
	);
});

test('fixed costs in a row are collected with their own amounts and links', () => {
	const cost = (id: string, name: string, amountCents: number, who: typeof jonas) =>
		item(id, 10, {
			kind: 'recurring',
			subject: name,
			change: 'created',
			amountCents,
			href: `/recurring?highlight=${id}`,
			...who,
		});
	const alone = item('later', 10, { kind: 'chore', subject: 'Bad putzen', change: 'done' });
	const entries = feed([cost('a', 'Strom', 8800, mina), cost('b', 'Miete', 900, jonas), alone]);
	assert.equal(entries.length, 2);
	assert.deepEqual(
		entries[0]?.bundle?.map(({ name, by, amountCents, href }) => [
			name,
			by.name,
			amountCents,
			href,
		]),
		[
			['Strom', 'Mina', 8800, '/recurring?highlight=a'],
			['Miete', 'Jonas', 900, '/recurring?highlight=b'],
		],
	);
	const [mine] = feed([cost('a', 'Strom', 8800, jonas), cost('b', 'Miete', 900, jonas)]);
	assert.equal(mine?.text, 'hast 2 Fixkosten eingetragen.');
});

test('shopping in a row becomes one entry, also across people', () => {
	const bought = (id: string, name: string, who: typeof jonas) =>
		item(id, 10, { kind: 'shopping', subject: name, change: 'bought', ...who });
	const entries = feed([bought('a', 'Brot', mina), bought('b', 'Butter', jonas)]);
	assert.equal(entries.length, 1);
	assert.ok(entries[0] && isShared(entries[0]));
	assert.deepEqual(
		entries[0]?.bundle?.map(({ name, by }) => [name, by.name]),
		[
			['Brot', 'Mina'],
			['Butter', 'Jonas'],
		],
	);
	assert.equal(entries[0]?.joined, false);
});

test('several answers to an older post become one entry with everybody who answered', () => {
	const answer = (id: string, who: typeof jonas) =>
		item(id, 10, {
			kind: 'audit',
			change: 'answered',
			subject: 'Wer hat Zeit?',
			href: heating,
			...who,
		});
	const entries = feed([answer('c', mina), answer('b', jonas), answer('a', mina)]);
	assert.deepEqual(
		entries.map((entry) => entry.item.id),
		['c'],
	);
	assert.equal(entries[0]?.answers?.count, 3);
	assert.deepEqual(entries[0]?.answers?.people.map(({ name }) => name).sort(), ['Jonas', 'Mina']);
	assert.equal(feed([answer('only', mina)])[0]?.answers, undefined);

	// Who answered last also marked the post as done: nobody's answer goes missing.
	const resolved = item('r', 10, {
		kind: 'audit',
		change: 'resolved',
		subject: 'Wer hat Zeit?',
		href: heating,
	});
	for (const items of [
		[resolved, answer('b', jonas), answer('a', mina)],
		[answer('b', jonas), resolved, answer('a', mina)],
	]) {
		const mixed = feed(items);
		assert.deepEqual(mixed.map((entry) => entry.item.id).sort(), ['b', 'r']);
		assert.equal(mixed.find((entry) => entry.item.id === 'b')?.answers?.count, 2);
	}
});

test('older days come week by week and no day is lost between them and the newest ones', () => {
	const day = (date: string) => ({ date, entries: [] });
	const { recent, weeks } = recentAndWeeks(
		['2026-12-27', '2026-12-25', '2026-12-24', '2026-12-20', '2026-12-14', '2026-12-13'].map(day),
	);
	assert.deepEqual(
		recent.map(({ date }) => date),
		['2026-12-27', '2026-12-25'],
	);
	assert.deepEqual(
		weeks.map(({ from, to, days }) => [from, to, days.length]),
		[
			['2026-12-21', '2026-12-24', 1],
			['2026-12-14', '2026-12-20', 2],
			['2026-12-07', '2026-12-13', 1],
		],
	);
});
