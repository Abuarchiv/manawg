import assert from 'node:assert/strict';
import test from 'node:test';
import {
	buildEqualSplits,
	buildShareSplits,
	distributeCentsByWeights,
	distributeCentsEqually,
	resplitByShares,
	settledAtForOwnShare,
	splitValidationErrorCode,
	validateSplits,
	withoutShares,
} from './split-math';

test('an equal split adds up exactly and differs by at most one cent', () => {
	assert.deepEqual(distributeCentsEqually(1000, ['a', 'b', 'c']), [334, 333, 333]);
	assert.deepEqual(distributeCentsEqually(1, ['a', 'b']), [1, 0]);
});

test('an equal split refuses broken input instead of losing cents', () => {
	assert.throws(() => distributeCentsEqually(10.5, ['a']), /non-negative integer/);
	assert.throws(() => distributeCentsEqually(-1, ['a']), /non-negative integer/);
	assert.throws(() => distributeCentsEqually(100, []), /must not be empty/);
});

test('the leftover cent rotates, also for a negative offset', () => {
	const owner = (offset: number) =>
		buildEqualSplits(100, ['a', 'b', 'c'], offset).find((s) => s.amountCents === 34)
			?.debtorMemberId;
	assert.deepEqual([0, 1, 2, 3].map(owner), ['a', 'b', 'c', 'a']);
	assert.equal(owner(-1), 'c');
});

test('client splits must be whole, positive, unique and add up', () => {
	const a = { debtorMemberId: 'a', amountCents: 50 };
	assert.deepEqual(validateSplits(100, [a, { debtorMemberId: 'b', amountCents: 50 }]), {
		ok: true,
		splits: [a, { debtorMemberId: 'b', amountCents: 50 }],
	});
	assert.deepEqual(validateSplits(0, []), { ok: false, reason: 'empty' });
	assert.deepEqual(validateSplits(100, [{ debtorMemberId: 'a', amountCents: 99.5 }]), {
		ok: false,
		reason: 'invalid_amount',
	});
	assert.deepEqual(validateSplits(100, [a, a]), { ok: false, reason: 'duplicate_debtor' });
	assert.deepEqual(validateSplits(100, [a]), { ok: false, reason: 'sum_mismatch' });
});

test('each split failure has its own error code', () => {
	assert.equal(splitValidationErrorCode('duplicate_debtor'), 'splits_duplicate_debtor');
	assert.equal(splitValidationErrorCode('sum_mismatch'), 'splits_sum_mismatch');
	assert.equal(splitValidationErrorCode('empty'), 'splits_invalid');
});

test("the payer's own share is stored as settled, everyone else's as open", () => {
	assert.ok(settledAtForOwnShare('a', 'a') instanceof Date);
	assert.equal(settledAtForOwnShare('b', 'a'), null);
});

test('a weighted split adds up exactly and follows the weights', () => {
	assert.deepEqual(distributeCentsByWeights(1000, [2, 1]), [667, 333]);
	assert.deepEqual(distributeCentsByWeights(1000, [3, 2, 1]), [500, 333, 167]);
	// 100 cents over 1:1:1 leaves one cent; 100 over 2:1:1 is exact.
	assert.deepEqual(distributeCentsByWeights(100, [2, 1, 1]), [50, 25, 25]);
	assert.deepEqual(distributeCentsByWeights(0, [2, 1]), [0, 0]);
});

test('the leftover cents go to the largest remainders, ties in input order', () => {
	// 10 cents at 1:1:1 -> quotas 3.33 each, the first debtor gets the cent.
	assert.deepEqual(distributeCentsByWeights(10, [1, 1, 1]), [4, 3, 3]);
	// 5 cents at 3:1:1 -> quotas 3, 1, 1 exactly.
	assert.deepEqual(distributeCentsByWeights(5, [3, 1, 1]), [3, 1, 1]);
	// 7 cents at 4:1:1 -> quotas 4.67, 1.17, 1.17: the cent goes to the biggest remainder.
	assert.deepEqual(distributeCentsByWeights(7, [4, 1, 1]), [5, 1, 1]);
	// 1 cent at 1:2 -> the weight-2 debtor has the larger remainder.
	assert.deepEqual(distributeCentsByWeights(1, [1, 2]), [0, 1]);
});

test('equal weights are exactly the equal split, for every amount', () => {
	for (let amount = 0; amount < 200; amount += 1) {
		for (const n of [1, 2, 3, 4, 7]) {
			const ids = Array.from({ length: n }, (_, i) => `m${i}`);
			assert.deepEqual(
				distributeCentsByWeights(
					amount,
					ids.map(() => 1),
				),
				distributeCentsEqually(amount, ids),
			);
		}
	}
});

test('a weighted split sums to the amount and stays within a cent of the exact quota', () => {
	const weights = [9, 1, 4, 2, 7];
	const total = weights.reduce((sum, w) => sum + w, 0);
	for (let amount = 0; amount < 500; amount += 7) {
		const shares = distributeCentsByWeights(amount, weights);
		assert.equal(
			shares.reduce((sum, cents) => sum + cents, 0),
			amount,
		);
		shares.forEach((cents, i) => {
			assert.ok(Math.abs(cents - (amount * (weights[i] ?? 0)) / total) < 1);
		});
	}
});

test('a weighted split refuses broken weights', () => {
	assert.throws(() => distributeCentsByWeights(100, [1, 0]), /positive integers/);
	assert.throws(() => distributeCentsByWeights(100, [1, 1.5]), /positive integers/);
	assert.throws(() => distributeCentsByWeights(100, []), /must not be empty/);
});

test('share splits keep their weights and rotate the tie-break like an equal split', () => {
	const entries = [
		{ debtorMemberId: 'a', shares: 1 },
		{ debtorMemberId: 'b', shares: 1 },
		{ debtorMemberId: 'c', shares: 1 },
	];
	for (const offset of [0, 1, 2, -1]) {
		const weighted = buildShareSplits(100, entries, offset);
		const equal = buildEqualSplits(100, ['a', 'b', 'c'], offset);
		assert.deepEqual(withoutShares(weighted), equal);
		assert.ok(weighted.every((split) => split.shares === 1));
	}
});

test('a template re-splits from its weights and refuses a split without them', () => {
	const stored = [
		{ debtorMemberId: 'a', amountCents: 667, shares: 2 },
		{ debtorMemberId: 'b', amountCents: 333, shares: 1 },
	];
	assert.deepEqual(resplitByShares(stored, 1100), [
		{ debtorMemberId: 'a', amountCents: 733, shares: 2 },
		{ debtorMemberId: 'b', amountCents: 367, shares: 1 },
	]);
	assert.equal(resplitByShares([{ debtorMemberId: 'a', amountCents: 100 }], 200), null);
	assert.equal(resplitByShares([], 200), null);
});

test('weights must agree with the cents of the split they sit on', () => {
	const weighted = (a: number, b: number, shares: [number, number] = [1, 1]) => [
		{ debtorMemberId: 'a', amountCents: a, shares: shares[0] },
		{ debtorMemberId: 'b', amountCents: b, shares: shares[1] },
	];
	assert.equal(validateSplits(100, weighted(50, 50)).ok, true);
	assert.equal(validateSplits(101, weighted(51, 50)).ok, true);
	assert.equal(validateSplits(101, weighted(50, 51)).ok, true);
	assert.deepEqual(validateSplits(100, weighted(70, 30)), { ok: false, reason: 'shares_mismatch' });
	assert.equal(validateSplits(100, weighted(67, 33, [2, 1])).ok, true);
	assert.equal(validateSplits(100, weighted(50, 50, [2, 1])).ok, false);
	assert.deepEqual(
		validateSplits(100, [
			{ debtorMemberId: 'a', amountCents: 50, shares: 1 },
			{ debtorMemberId: 'b', amountCents: 50 },
		]),
		{ ok: false, reason: 'shares_mismatch' },
	);
	assert.equal(splitValidationErrorCode('shares_mismatch'), 'splits_invalid');
});

test('weights accept only the cents the largest-remainder rule books, a choice only on a tie', () => {
	const weighted = (a: number, b: number, shares: [number, number]) => [
		{ debtorMemberId: 'a', amountCents: a, shares: shares[0] },
		{ debtorMemberId: 'b', amountCents: b, shares: shares[1] },
	];
	// 10 cents at 2:1 are 6.67 / 3.33: the cent goes to the larger remainder, always 7 / 3.
	assert.equal(validateSplits(10, weighted(7, 3, [2, 1])).ok, true);
	assert.deepEqual(validateSplits(10, weighted(6, 4, [2, 1])), {
		ok: false,
		reason: 'shares_mismatch',
	});
	// 1:1:1 of 100 leaves one cent to three equal remainders: any single recipient is canonical.
	const thirds = (cents: [number, number, number]) =>
		cents.map((amountCents, index) => ({ debtorMemberId: `m${index}`, amountCents, shares: 1 }));
	assert.equal(validateSplits(100, thirds([34, 33, 33])).ok, true);
	assert.equal(validateSplits(100, thirds([33, 33, 34])).ok, true);
	// 3:2:2 of 100 are 42.86 / 28.57 / 28.57: the 3-weight takes one cent, the tied pair shares the other.
	const mixed = (cents: [number, number, number]) =>
		cents.map((amountCents, index) => ({
			debtorMemberId: `m${index}`,
			amountCents,
			shares: index === 0 ? 3 : 2,
		}));
	assert.equal(validateSplits(100, mixed([43, 29, 28])).ok, true);
	assert.equal(validateSplits(100, mixed([43, 28, 29])).ok, true);
	assert.equal(validateSplits(100, mixed([42, 29, 29])).ok, false);
});
