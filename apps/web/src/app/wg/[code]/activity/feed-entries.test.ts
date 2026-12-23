import assert from 'node:assert/strict';
import test from 'node:test';
import type { ActivityItem } from '@/composition/activity';

const { serverRenderContext } = await import('@/core/i18n/render-context');
const { buildFeed, isShared } = await import('./feed-entries');

const { render } = serverRenderContext('de');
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
const feed = (items: ActivityItem[]) =>
	buildFeed(items, items, 'jonas', render).flatMap((day) => day.entries);

test('answers go below their post and count only while they exist', () => {
	const href = '/pinboard#a1';
	const answer = 'hat eine Antwort geschrieben.';
	const post = item('post', 10, { kind: 'announcement', text: 'Wer hat Zeit?', href });
	const answers = [
		item('gone', 12, { kind: 'audit', text: 'hat eine Antwort entfernt.', href, ...mina }),
		item('second', 11, { kind: 'audit', text: answer, href, ...mina }),
		item('first', 11, { kind: 'audit', text: answer, href, ...mina }),
	];
	const entries = feed([...answers, post]);
	assert.deepEqual(
		entries.map((entry) => entry.item.id),
		['gone', 'post'],
	);
	assert.deepEqual(entries.at(-1)?.answers, { count: 1, people: [{ id: 'mina', name: 'Mina' }] });

	// Without the post in sight an answer names it.
	const [alone] = buildFeed(answers.slice(1, 2), [...answers, post], 'jonas', render).flatMap(
		(day) => day.entries,
	);
	assert.equal(alone?.text, 'hat auf deinen Beitrag geantwortet.');
	assert.equal(alone?.detail, 'Wer hat Zeit?');
});

test('the newest entry leads, and only the biggest expense of a week gets a picture', () => {
	const expense = (id: string, day: number, text: string, amountCents: number) =>
		item(id, day, { text, amountCents, currency: 'EUR' });
	const entries = feed([
		item('done', 21, { kind: 'chore', text: 'Bad putzen erledigt' }),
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
			text: `${name} bei den Fixkosten eingetragen`,
			amountCents,
			href: `/expenses?recurring=${id}`,
			...who,
		});
	const alone = item('later', 10, { kind: 'chore', text: 'Bad putzen erledigt' });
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
			['Strom', 'Mina', 8800, '/expenses?recurring=a'],
			['Miete', 'Jonas', 900, '/expenses?recurring=b'],
		],
	);
	const [mine] = feed([cost('a', 'Strom', 8800, jonas), cost('b', 'Miete', 900, jonas)]);
	assert.equal(mine?.text, 'hast 2 Fixkosten eingetragen.');
});

test('shopping in a row becomes one entry, also across people', () => {
	const bought = (id: string, name: string, who: typeof jonas) =>
		item(id, 10, { kind: 'shopping', text: `${name} gekauft`, ...who });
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
