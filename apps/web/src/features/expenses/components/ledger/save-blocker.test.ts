import assert from 'node:assert/strict';
import test from 'node:test';
import { saveBlocker } from './save-blocker';

const form: Parameters<typeof saveBlocker>[0] = {
	amountText: '11,70',
	splitMode: 'equal',
	manualSplits: {},
	people: [
		{ id: 'me', name: 'Jonas', active: true },
		{ id: 'leo', name: 'Leo', active: true },
	],
	splits: [{ debtorMemberId: 'me', amountCents: 1170 }],
	settledNames: [],
	payer: { id: 'me', name: 'Jonas' },
	identityMemberId: 'me',
	currency: 'EUR',
	locale: 'de',
};
const blocks = (changes: Partial<typeof form>) => {
	const found = saveBlocker({ ...form, ...changes });
	return found && [found.reason.key.replace('expenses-form.blocked.', ''), found.target];
};

test('a complete expense and one without an amount have no blocker', () => {
	assert.equal(blocks({}), null);
	assert.equal(blocks({ amountText: '', splits: null }), null);
	assert.equal(blocks({ amountText: '0', splits: null }), null);
});

test('an amount that cannot be read is told by its own field', () => {
	assert.deepEqual(blocks({ amountText: '1,2,3', splits: null }), ['amount', undefined]);
	assert.deepEqual(blocks({ amountText: '20000000', splits: null }), ['amount', undefined]);
});

test('open cents lead to the first empty share, too many to the first one', () => {
	const manual = { splitMode: 'manual', splits: null } as const;
	assert.deepEqual(blocks({ ...manual, manualSplits: { me: '7,80' } }), ['open', 'share-leo']);
	assert.deepEqual(blocks({ ...manual, manualSplits: { me: '9', leo: '9' } }), [
		'tooMuch',
		'share-me',
	]);
	assert.deepEqual(blocks({ ...manual, manualSplits: { me: '1,2,3' } }), ['open', undefined]);
});

test('an expense someone else paid needs a share of my own', () => {
	const leoPaid = { payer: { id: 'leo', name: 'Leo' } };
	assert.equal(blocks(leoPaid), null);
	const withoutMe = { ...leoPaid, splits: [{ debtorMemberId: 'leo', amountCents: 1170 }] };
	assert.deepEqual(blocks(withoutMe), ['ownShare', 'participant-me']);
	assert.deepEqual(blocks({ ...withoutMe, splitMode: 'shares' }), ['ownShare', 'weight-me']);
});

test('a paid share comes before everything else', () => {
	assert.deepEqual(blocks({ amountText: '1,2,3', settledNames: ['Leo'] }), [
		'settledShare',
		'expense-settled-shares',
	]);
});
