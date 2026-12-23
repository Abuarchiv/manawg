import assert from 'node:assert/strict';
import test from 'node:test';
import type { ActivityItem } from '@/composition/activity';

const { serverRenderContext } = await import('@/core/i18n/render-context');
const { buildFeed, entriesAboveOpen, groupChanges, isShared } = await import('./feed-entries');

const german = serverRenderContext('de');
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
	assert.equal(
		entries.some((entry) => entry.lead),
		false,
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

test('large pictures of changes have calm rows between them and show every entry once a day', () => {
	const changes = (id: string, who = jonas) => [
		edit(`${id}2`, { href: `/chores?highlight=${id}`, ...who }),
		edit(`${id}1`, { href: `/chores?highlight=${id}`, change: 'created', ...who }),
	];
	const twice = (id: string) => [edit(`${id}2`, { href: id }), edit(`${id}1`, { href: id })];
	const large = (...rows: ActivityItem[][]) =>
		feed(rows.flat()).map((entry) => Boolean(entry.large));
	assert.deepEqual(large(changes('a'), changes('b'), changes('c'), changes('d')), [
		true,
		false,
		false,
		true,
	]);
	const again = changes('a', mina);
	assert.deepEqual(large(changes('a'), changes('b'), changes('c'), again), [
		true,
		false,
		false,
		false,
	]);
	// One kind of change is a plain row, unless it is the newest thing on the page.
	const [one, other] = [twice('/chores?highlight=e'), twice('/chores?highlight=f')];
	assert.deepEqual(large(one, changes('b'), changes('c'), other), [true, false, false, false]);
});

test('a post without known words is named by its kind', () => {
	const unknown = (id: string, detail?: string) =>
		item(id, 10, { kind: 'audit', change: 'edited', href: heating, ...(detail && { detail }) });
	assert.equal(
		feed([unknown('b', 'Problem'), unknown('a')])[0]?.detail,
		'Problem auf der Pinnwand',
	);
	assert.equal(feed([unknown('b'), unknown('a')])[0]?.detail, 'Beitrag auf der Pinnwand');
});

test('what is open comes after the newest entries, but never within one minute', () => {
	const chore = (id: string, time: string) =>
		item(id, 10, { change: 'done', subject: id, timestamp: `2026-12-10T${time}.000Z` });
	const above = (...items: ActivityItem[]) => entriesAboveOpen(feed(items));
	assert.equal(above(chore('c', '12:09:00'), chore('b', '12:05:00'), chore('a', '12:01:00')), 2);
	assert.equal(above(chore('c', '12:09:00'), chore('b', '12:05:40'), chore('a', '12:05:10')), 3);
	assert.equal(above(edit('c'), edit('b'), chore('a', '11:00:00')), 1);
	assert.equal(above(edit('c'), edit('b'), chore('a', '12:00:00')), 2);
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
	// A post older than the loaded rows still has its words, but not its author.
	assert.equal(feed([answer('later', 11)])[0]?.text, 'hat auf einen Beitrag geantwortet.');
});

test('the newest entry leads, and only the biggest expense of a week gets a picture', () => {
	const expense = (id: string, day: number, text: string, amountCents: number) =>
		item(id, day, { text, subject: text, change: 'paid', amountCents, currency: 'EUR' });
	const entries = feed([
		item('done', 21, { kind: 'chore', subject: 'Bad putzen', change: 'done' }),
		expense('pizza', 20, 'Pizza', 4250),
		expense('kino', 18, 'Kino', 3600),
		expense('brot', 10, 'Brot', 900),
		expense('pizza-again', 1, 'Pizza', 5000),
	]);
	assert.deepEqual(
		entries.filter((entry) => entry.lead).map((entry) => entry.item.id),
		['done'],
	);
	assert.deepEqual(
		entries.filter((entry) => entry.picture !== undefined).map((entry) => entry.item.id),
		['pizza'],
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
