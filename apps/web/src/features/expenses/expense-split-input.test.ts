import assert from 'node:assert/strict';
import test from 'node:test';

const {
	buildSplitsFromForm,
	equalSplitParticipants,
	isUnreadableShare,
	parseShareWeight,
	remainderCandidates,
	settledSharesChangedByEdit,
} = await import('./expense-split-input');
const { distributeRemainderCents } = await import('./components/ledger/manual-split-distribute');

const members = [
	{ id: 'a', active: true },
	{ id: 'b', active: true },
	{ id: 'c', active: true },
];

test('an equal split saved with a rotation offset reopens as equal', () => {
	// 10,01 € over three people: one of them carries the extra cent. The
	// rotation seed moves that cent away from the first member.
	for (const rotationOffset of [0, 1, 2, 5]) {
		const result = buildSplitsFromForm({
			splitMode: 'equal',
			members,
			manualSplits: {},
			amountCents: 1001,
			rotationOffset,
			currency: 'EUR',
			locale: 'de' as const,
		});
		assert.ok(result.ok);
		assert.notEqual(
			equalSplitParticipants(1001, result.splits, members),
			null,
			`offset ${rotationOffset}`,
		);
	}
});

test('an uneven manual split is not mistaken for an equal one', () => {
	const splits = [
		{ debtorMemberId: 'a', amountCents: 333 },
		{ debtorMemberId: 'b', amountCents: 333 },
		{ debtorMemberId: 'c', amountCents: 335 },
	];
	assert.equal(equalSplitParticipants(1001, splits, members), null);
});

test('a split missing an active member is not equal', () => {
	const splits = [
		{ debtorMemberId: 'a', amountCents: 334 },
		{ debtorMemberId: 'a', amountCents: 334 },
		{ debtorMemberId: 'b', amountCents: 333 },
	];
	assert.equal(equalSplitParticipants(1001, splits, members), null);
});

test('"Rest aufteilen" never assigns cents to a moved-out member when creating', () => {
	// Regression: create mode offered every member, moved-out ones included,
	// so the remainder landed on them and the POST failed with
	// member_not_in_wg.
	const wg = [...members, { id: 'gone', active: false }];
	const targets = remainderCandidates(wg);
	assert.deepEqual(
		targets.map((m) => m.id),
		['a', 'b', 'c'],
	);
	const next = distributeRemainderCents({}, targets, 3000, 'EUR', 'de');
	assert.equal(next.gone, undefined);
	const result = buildSplitsFromForm({
		splitMode: 'manual',
		members: wg,
		manualSplits: next,
		amountCents: 3000,
		rotationOffset: 0,
		currency: 'EUR',
		locale: 'de' as const,
	});
	assert.ok(result.ok);
	assert.deepEqual(
		result.splits.map((split) => split.debtorMemberId),
		['a', 'b', 'c'],
	);
});

test('editing an equal split keeps each member share when amount and debtors are unchanged', () => {
	// Regression: a description-only edit re-rotated the leftover cent with
	// a new offset, moved it to another member and so changed a share the
	// server would then reopen even if it was already settled.
	const saved = buildSplitsFromForm({
		splitMode: 'equal',
		members,
		manualSplits: {},
		amountCents: 1001,
		rotationOffset: 1,
		currency: 'EUR',
		locale: 'de' as const,
	});
	assert.ok(saved.ok);
	const savedByMember = Object.fromEntries(
		saved.splits.map((split) => [split.debtorMemberId, split.amountCents]),
	);
	for (const rotationOffset of [0, 1, 2, 7]) {
		const result = buildSplitsFromForm({
			splitMode: 'equal',
			members,
			manualSplits: {},
			amountCents: 1001,
			rotationOffset,
			currency: 'EUR',
			locale: 'de' as const,
			previousSplits: saved.splits,
		});
		assert.ok(result.ok);
		assert.deepEqual(
			Object.fromEntries(result.splits.map((split) => [split.debtorMemberId, split.amountCents])),
			savedByMember,
		);
	}
});

test('editing an equal split re-splits when the amount or the debtors change', () => {
	const previousSplits = [
		{ debtorMemberId: 'a', amountCents: 333 },
		{ debtorMemberId: 'b', amountCents: 334 },
		{ debtorMemberId: 'c', amountCents: 334 },
	];
	const changedAmount = buildSplitsFromForm({
		splitMode: 'equal',
		members,
		manualSplits: {},
		amountCents: 1002,
		rotationOffset: 0,
		currency: 'EUR',
		locale: 'de' as const,
		previousSplits,
	});
	assert.ok(changedAmount.ok);
	assert.deepEqual(
		changedAmount.splits.map((split) => split.amountCents),
		[334, 334, 334],
	);
	const changedMembers = buildSplitsFromForm({
		splitMode: 'equal',
		members: [...members, { id: 'd', active: true }],
		manualSplits: {},
		amountCents: 1001,
		rotationOffset: 0,
		currency: 'EUR',
		locale: 'de' as const,
		previousSplits,
	});
	assert.ok(changedMembers.ok);
	assert.deepEqual(
		changedMembers.splits.map((split) => [split.debtorMemberId, split.amountCents]),
		[
			['a', 251],
			['b', 250],
			['c', 250],
			['d', 250],
		],
	);
});

test('an equal split can be limited to chosen participants', () => {
	const result = buildSplitsFromForm({
		splitMode: 'equal',
		members,
		manualSplits: {},
		amountCents: 1001,
		rotationOffset: 0,
		currency: 'EUR',
		locale: 'de' as const,
		participantIds: ['b', 'c'],
	});
	assert.ok(result.ok);
	assert.deepEqual(result.splits.map((s) => s.debtorMemberId).sort(), ['b', 'c']);
	assert.equal(
		result.splits.reduce((sum, s) => sum + s.amountCents, 0),
		1001,
	);
});

test('an equal split without any usable participant is refused', () => {
	for (const participantIds of [[], ['gone']]) {
		const result = buildSplitsFromForm({
			splitMode: 'equal',
			members,
			manualSplits: {},
			amountCents: 1000,
			rotationOffset: 0,
			currency: 'EUR',
			locale: 'de' as const,
			participantIds,
		});
		assert.deepEqual(result, { ok: false, reason: 'no_members' });
	}
});

test('a saved equal split among a subset reopens with that subset', () => {
	const subset = [
		{ debtorMemberId: 'a', amountCents: 500 },
		{ debtorMemberId: 'c', amountCents: 500 },
	];
	assert.deepEqual(equalSplitParticipants(1000, subset, members), ['a', 'c']);
	assert.equal(
		equalSplitParticipants(
			1000,
			[
				{ debtorMemberId: 'a', amountCents: 600 },
				{ debtorMemberId: 'c', amountCents: 400 },
			],
			members,
		),
		null,
	);
	assert.equal(
		equalSplitParticipants(1000, subset, [
			{ id: 'a', active: true },
			{ id: 'c', active: false },
		]),
		null,
	);
});

test('edits that change paid shares are reported, unchanged and own shares are not', () => {
	const paid = '2026-01-01T00:00:00.000Z';
	const previous = [
		{ debtorMemberId: 'payer', amountCents: 500, settledAt: paid },
		{ debtorMemberId: 'b', amountCents: 500, settledAt: paid },
		{ debtorMemberId: 'c', amountCents: 500, settledAt: paid },
		{ debtorMemberId: 'd', amountCents: 500, settledAt: null },
	];
	const next = [
		{ debtorMemberId: 'payer', amountCents: 600 },
		{ debtorMemberId: 'b', amountCents: 600 },
		{ debtorMemberId: 'c', amountCents: 500 },
		{ debtorMemberId: 'd', amountCents: 700 },
	];
	assert.deepEqual(settledSharesChangedByEdit(previous, next, 'payer'), [
		{ debtorMemberId: 'b', previousCents: 500, nextCents: 600 },
	]);
	assert.deepEqual(
		settledSharesChangedByEdit(previous, [{ debtorMemberId: 'c', amountCents: 500 }], 'payer'),
		[{ debtorMemberId: 'b', previousCents: 500, nextCents: null }],
	);
});

test('the shares reported as changed are exactly the ones the server refuses to change', async () => {
	const { splitChangeViolation } = await import('./split-math');
	const paid = new Date('2026-01-01T00:00:00.000Z');
	const previous = [
		{ debtorMemberId: 'payer', amountCents: 500, settledAt: paid },
		{ debtorMemberId: 'b', amountCents: 500, settledAt: paid },
		{ debtorMemberId: 'c', amountCents: 500, settledAt: null },
	];
	const active = new Set(['payer', 'b', 'c']);
	const edits = [
		[
			{ debtorMemberId: 'payer', amountCents: 500 },
			{ debtorMemberId: 'b', amountCents: 500 },
			{ debtorMemberId: 'c', amountCents: 500 },
		],
		[
			{ debtorMemberId: 'payer', amountCents: 700 },
			{ debtorMemberId: 'b', amountCents: 500 },
			{ debtorMemberId: 'c', amountCents: 300 },
		],
		[
			{ debtorMemberId: 'payer', amountCents: 400 },
			{ debtorMemberId: 'b', amountCents: 600 },
			{ debtorMemberId: 'c', amountCents: 500 },
		],
		[
			{ debtorMemberId: 'payer', amountCents: 1000 },
			{ debtorMemberId: 'c', amountCents: 500 },
		],
	];
	for (const next of edits) {
		const changed = settledSharesChangedByEdit(
			previous.map((split) => ({ ...split, settledAt: split.settledAt?.toISOString() ?? null })),
			next,
			'payer',
		);
		const violation = splitChangeViolation(previous, next, active, 'payer');
		assert.equal(changed.length > 0, violation === 'expense_has_settled_shares');
	}
});

test('isUnreadableShare flags only filled shares that cannot be read', () => {
	assert.equal(isUnreadableShare('', 'EUR', 'de'), false);
	assert.equal(isUnreadableShare('  ', 'EUR', 'de'), false);
	assert.equal(isUnreadableShare(undefined, 'EUR', 'de'), false);
	assert.equal(isUnreadableShare('5', 'EUR', 'de'), false);
	assert.equal(isUnreadableShare('5,00', 'EUR', 'de'), false);
	assert.equal(isUnreadableShare('abc', 'EUR', 'de'), true);
	assert.equal(isUnreadableShare('-1', 'EUR', 'de'), true);
});

test('a split by shares allocates by weight, skips empty members and rotates ties', () => {
	const input = {
		splitMode: 'shares' as const,
		members,
		manualSplits: { a: '2', b: '1', c: '' },
		amountCents: 1000,
		rotationOffset: 0,
		currency: 'EUR',
		locale: 'de' as const,
	};
	assert.deepEqual(buildSplitsFromForm(input), {
		ok: true,
		splits: [
			{ debtorMemberId: 'a', amountCents: 667, shares: 2 },
			{ debtorMemberId: 'b', amountCents: 333, shares: 1 },
		],
	});
	// Equal weights give the same cents as an equal split with the same rotation.
	const equalWeights = { a: '1', b: '1', c: '1' };
	for (const rotationOffset of [0, 1, 2]) {
		const byShares = buildSplitsFromForm({ ...input, manualSplits: equalWeights, rotationOffset });
		const equal = buildSplitsFromForm({ ...input, splitMode: 'equal', rotationOffset });
		assert.ok(byShares.ok && equal.ok);
		assert.deepEqual(
			byShares.ok &&
				byShares.splits.map(({ debtorMemberId, amountCents }) => ({ debtorMemberId, amountCents })),
			equal.ok && equal.splits,
		);
	}
});

test('a split by shares refuses unreadable or missing weights and ignores moved-out members', () => {
	const base = {
		splitMode: 'shares' as const,
		members,
		amountCents: 1000,
		rotationOffset: 0,
		currency: 'EUR',
		locale: 'de' as const,
	};
	for (const bad of ['x', '10', '1.5', '-1']) {
		assert.deepEqual(buildSplitsFromForm({ ...base, manualSplits: { a: bad, b: '1' } }), {
			ok: false,
			reason: 'invalid_weight',
		});
	}
	assert.deepEqual(buildSplitsFromForm({ ...base, manualSplits: { a: '0', b: '' } }), {
		ok: false,
		reason: 'invalid_weight',
	});
	const withMovedOut = [...members, { id: 'd', active: false }];
	const result = buildSplitsFromForm({
		...base,
		members: withMovedOut,
		manualSplits: { a: '1', d: '5' },
	});
	assert.deepEqual(result, {
		ok: true,
		splits: [{ debtorMemberId: 'a', amountCents: 1000, shares: 1 }],
	});
	assert.equal(parseShareWeight(' 3 '), 3);
	assert.equal(parseShareWeight(''), 0);
});

test('a queued recurring template keeps its shares when its draft is edited and re-saved', async () => {
	const { buildQueueEditDraft } = await import('@/core/offline/queue-edit-draft');
	const { buildShareSplits, validateSplits } = await import('./split-math');
	const queued = buildShareSplits(
		3000,
		[
			{ debtorMemberId: 'a', shares: 2 },
			{ debtorMemberId: 'b', shares: 1 },
		],
		0,
	);
	const draft = buildQueueEditDraft(
		{
			id: 'recurring:CODE:1:internet',
			type: 'recurring.create',
			payload: { description: 'Internet', amountCents: 3000, splits: queued },
		} as never,
		'Europe/Berlin',
	)?.draft;
	assert.equal(draft?.splitMode, 'shares');
	assert.deepEqual(draft?.manualSplits, { a: '2', b: '1' });

	// Saving only the description resends the same split, the weights included.
	for (const amountCents of [3000, 3001]) {
		const result = buildSplitsFromForm({
			splitMode: draft?.splitMode as 'shares',
			members: [
				{ id: 'a', active: true },
				{ id: 'b', active: true },
			],
			manualSplits: draft?.manualSplits as Record<string, string>,
			amountCents,
			rotationOffset: 0,
			currency: 'EUR',
			locale: 'de' as const,
		});
		assert.ok(result.ok);
		assert.deepEqual(
			result.splits.map((split) => split.shares),
			[2, 1],
		);
		assert.equal(validateSplits(amountCents, result.splits).ok, true);
	}
});
