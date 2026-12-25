import assert from 'node:assert/strict';
import test from 'node:test';

const { missingFromTemplate, missingKey, splitsWith, takeInBody, templatesMissingPeople } =
	await import('./recurring-missing');
const { validateSplits } = await import('./split-math');

const BEFORE = '2027-01-01T10:00:00.000Z';
const CREATED = '2027-02-01T10:00:00.000Z';
const AFTER = '2027-03-01T10:00:00.000Z';

const person = (id: string, joinedAt = BEFORE, active = true) => ({ id, joinedAt, active });
const flat = [person('alex'), person('ben'), person('mina', AFTER)];

function template(overrides: Record<string, unknown> = {}) {
	return {
		id: 'rent',
		paidByMemberId: 'alex',
		createdByMemberId: 'alex',
		amountCents: 90000,
		createdAt: CREATED,
		updatedAt: CREATED,
		nextDueAt: AFTER,
		pausedAt: null,
		splits: [
			{ debtorMemberId: 'alex', amountCents: 45000 },
			{ debtorMemberId: 'ben', amountCents: 45000 },
		],
		...overrides,
	};
}

test('someone who moved in after the template was created is missing from it', () => {
	assert.deepEqual(missingFromTemplate(template(), flat), ['mina']);
});

test('two new people are both missing', () => {
	assert.deepEqual(missingFromTemplate(template(), [...flat, person('tom', AFTER)]), [
		'mina',
		'tom',
	]);
});

test('a split between some of those who were there is left alone', () => {
	const members = [...flat, person('carla')];
	assert.deepEqual(missingFromTemplate(template(), members), []);
});

test('who was already there when the template was created is not reported', () => {
	assert.deepEqual(missingFromTemplate(template(), [person('alex'), person('ben')]), []);
	assert.deepEqual(missingFromTemplate(template(), [...flat.slice(0, 2), person('mina')]), []);
});

test('someone who moved out before does not count as left out on purpose', () => {
	const members = [...flat, person('carla', BEFORE, false)];
	assert.deepEqual(missingFromTemplate(template(), members), ['mina']);
});

test('paused templates and templates naming a moved-out person are not reported', () => {
	assert.deepEqual(missingFromTemplate(template({ pausedAt: AFTER }), flat), []);
	const movedOut = [person('alex'), person('ben', BEFORE, false), person('mina', AFTER)];
	assert.deepEqual(missingFromTemplate(template(), movedOut), []);
});

test('whoever pays the template without a share was left out on purpose', () => {
	assert.deepEqual(missingFromTemplate(template({ paidByMemberId: 'mina' }), flat), []);
});

test('an equal split stays equal and adds up with odd cents', () => {
	const splits = splitsWith(
		template({
			amountCents: 10000,
			splits: [
				{ debtorMemberId: 'alex', amountCents: 5000 },
				{ debtorMemberId: 'ben', amountCents: 5000 },
			],
		}),
		['mina'],
	);
	assert.deepEqual(
		splits?.map((split) => split.amountCents),
		[3334, 3333, 3333],
	);
	assert.equal(validateSplits(10000, splits ?? []).ok, true);
});

test('a split by shares gives the new person one share and adds up', () => {
	const splits = splitsWith(
		template({
			amountCents: 10000,
			splits: [
				{ debtorMemberId: 'alex', amountCents: 6667, shares: 2 },
				{ debtorMemberId: 'ben', amountCents: 3333, shares: 1 },
			],
		}),
		['mina'],
	);
	assert.deepEqual(splits, [
		{ debtorMemberId: 'alex', amountCents: 5000, shares: 2 },
		{ debtorMemberId: 'ben', amountCents: 2500, shares: 1 },
		{ debtorMemberId: 'mina', amountCents: 2500, shares: 1 },
	]);
});

test('custom amounts are not changed here', () => {
	const custom = template({
		splits: [
			{ debtorMemberId: 'alex', amountCents: 60000 },
			{ debtorMemberId: 'ben', amountCents: 30000 },
		],
	});
	assert.equal(splitsWith(custom, ['mina']), null);
});

test('only the creator or an admin is told', () => {
	const run = (memberId: string, isAdmin: boolean) =>
		templatesMissingPeople([template()], flat, { memberId, isAdmin }).length;
	assert.equal(run('alex', false), 1);
	assert.equal(run('ben', true), 1);
	assert.equal(run('ben', false), 0);
	assert.equal(run('mina', false), 0);
});

test('an editor the server would refuse is not offered the change', () => {
	const paidByBen = template({
		paidByMemberId: 'ben',
		createdByMemberId: 'carla',
		splits: [{ debtorMemberId: 'ben', amountCents: 90000 }],
	});
	const members = [person('ben'), person('mina', AFTER), person('carla', AFTER)];
	assert.equal(
		templatesMissingPeople([paidByBen], members, { memberId: 'carla', isAdmin: false }).length,
		0,
	);
});

test('"leave it" hides that person on that template only', () => {
	const viewer = { memberId: 'alex', isAdmin: false };
	const left = new Set([missingKey('rent', 'mina')]);
	const both = [template(), template({ id: 'internet' })];
	assert.deepEqual(
		templatesMissingPeople(both, flat, viewer, left).map((entry) => entry.template.id),
		['internet'],
	);
});

test('the change carries the loaded versions so a concurrent edit wins', () => {
	const body = takeInBody(template(), []);
	assert.equal(body.expectedNextDueAt, AFTER);
	assert.equal(body.expectedUpdatedAt, CREATED);
});
