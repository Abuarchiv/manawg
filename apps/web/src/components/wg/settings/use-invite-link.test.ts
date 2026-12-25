import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';

// The hook runs without a DOM: two arrays stand in for React's state and refs.
let slots: unknown[] = [];
let cursor = 0;
const slot = (initial: unknown) => {
	const index = cursor++;
	if (!(index in slots)) slots[index] = initial;
	return index;
};
mock.module('react', {
	namedExports: {
		useState(initial: unknown) {
			const index = slot(initial);
			const set = (next: unknown) => {
				slots[index] = typeof next === 'function' ? next(slots[index]) : next;
			};
			return [slots[index], set];
		},
		useRef: (current: unknown) => slots[slot({ current })],
	},
});

type Listed = { id: string; useCount: number; maxUses: number };
let listed: Listed[] | null = [];
let created = 0;
let limitReached = false;
const inAnHour = () => new Date(Date.now() + 3_600_000).toISOString();
const link = (id: string, expiresAt = inAnHour()) => ({
	id,
	url: `https://x.test/${id}`,
	expiresAt,
});

mock.module('@/components/wg/invite-share', {
	namedExports: {
		createInvite: async () =>
			limitReached
				? { ok: false, message: { key: 'limit' } }
				: { ok: true, invite: link(`new-${++created}`) },
	},
});
mock.module('@/core/hooks/use-cached-fetch', {
	namedExports: { refreshCachedFetch: async () => undefined },
});
mock.module('@/core/infra/api-client', {
	namedExports: {
		apiFetch: async () => (listed ? { ok: true, data: { invites: listed } } : { ok: false }),
	},
});

const { useInviteLink: inviteLink } = await import('./use-invite-link');
const KEY = 'manawg:invite-link:CODE:me';
const stored = new Map<string, string>();
const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

function render() {
	cursor = 0;
	return inviteLink('CODE', 'me');
}
async function openSheet() {
	render().start();
	await new Promise(setImmediate);
	return render();
}

beforeEach(() => {
	slots = [];
	listed = [];
	created = 0;
	limitReached = false;
	stored.clear();
	Object.defineProperty(globalThis, 'localStorage', {
		configurable: true,
		value: {
			getItem: (key: string) => stored.get(key) ?? null,
			setItem: (key: string, value: string) => stored.set(key, value),
			removeItem: (key: string) => stored.delete(key),
		},
	});
});
afterEach(() => {
	if (original) Object.defineProperty(globalThis, 'localStorage', original);
	else Reflect.deleteProperty(globalThis, 'localStorage');
});

test('the first visit makes a link and the next one shows it again', async () => {
	assert.equal((await openSheet()).invite?.id, 'new-1');
	slots = [];
	listed = [{ id: 'new-1', useCount: 1, maxUses: 5 }];
	assert.equal((await openSheet()).invite?.id, 'new-1');
	assert.equal(created, 1);
});

for (const [why, kept, list] of [
	['was revoked', link('old'), []],
	['is used up', link('old'), [{ id: 'old', useCount: 5, maxUses: 5 }]],
	['has expired', link('old', new Date(0).toISOString()), [{ id: 'old', useCount: 0, maxUses: 5 }]],
] as const) {
	test(`a link that ${why} is replaced by a new one`, async () => {
		stored.set(KEY, JSON.stringify(kept));
		listed = [...list];
		assert.equal((await openSheet()).invite?.id, 'new-1');
	});
}

test('without an answer from the server the kept link stays', async () => {
	stored.set(KEY, JSON.stringify(link('old')));
	listed = null;
	assert.equal((await openSheet()).invite?.id, 'old');
	assert.equal(created, 0);
});

test('a revoked link is forgotten and a refused one says why', async () => {
	await openSheet();
	render().forget('new-1');
	assert.equal(render().invite, null);
	assert.equal(stored.size, 0);
	limitReached = true;
	assert.equal(await render().create(), false);
	assert.deepEqual(render().error, { key: 'limit' });
});
