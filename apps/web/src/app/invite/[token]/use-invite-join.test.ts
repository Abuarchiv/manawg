import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';

// The hook runs without a DOM: a small store stands in for React's state, refs and effects.
type Effect = () => undefined | (() => void);

const captured: string[] = [];
let slots: unknown[] = [];
let cursor = 0;
let effects: Array<{ slot: number; run: Effect }> = [];
let cleanups = new Map<number, () => void>();
let signedIn = false;
let pushed: string[] = [];
let previewAnswer: () => Response;

mock.module('react', {
	namedExports: {
		useState(initial: unknown) {
			const slot = cursor++;
			if (!(slot in slots)) slots[slot] = initial;
			const set = (next: unknown) => {
				slots[slot] = typeof next === 'function' ? next(slots[slot]) : next;
			};
			return [slots[slot], set];
		},
		useRef(current: unknown) {
			const slot = cursor++;
			if (!(slot in slots)) slots[slot] = { current };
			return slots[slot];
		},
		useEffect(run: Effect, deps: readonly unknown[]) {
			const slot = cursor++;
			const last = slots[slot] as readonly unknown[] | undefined;
			if (last?.every((dep, i) => Object.is(dep, deps[i]))) return;
			slots[slot] = deps;
			effects.push({ slot, run });
		},
	},
});
const router = { push: (path: string) => pushed.push(path), replace: () => undefined };
mock.module('next/navigation', { namedExports: { useRouter: () => router } });
mock.module('@/core/auth/session-hint', { namedExports: { hasSessionCookie: () => signedIn } });
mock.module('@/shared/i18n/message', {
	namedExports: { useMessage: () => (message: { key: string }) => message.key },
});
mock.module('@/shared/lib/analytics', {
	defaultExport: { capture: (event: string) => captured.push(event) },
});

const { useInviteJoin: inviteJoin } = await import('./use-invite-join');
const TOKEN = 'fixture-invite-token01';

let guest: Parameters<typeof inviteJoin>[1] = null;

function render() {
	cursor = 0;
	const result = inviteJoin(TOKEN, guest);
	for (const { slot, run } of effects.splice(0)) {
		cleanups.get(slot)?.();
		cleanups.delete(slot);
		const cleanup = run();
		if (cleanup) cleanups.set(slot, cleanup);
	}
	return result;
}

/** Renders until the lookup has settled, as React does after each state change. */
async function settle() {
	for (let i = 0; i < 5; i++) {
		render();
		await new Promise(setImmediate);
	}
	return render();
}

const IPHONE =
	'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1';
const page = Object.assign(new EventTarget(), { visibilityState: 'visible', getElementById() {} });
const browser = { userAgent: IPHONE };
const stored = new Map<string, string>();
const originals = new Map(
	(['document', 'navigator', 'fetch', 'sessionStorage'] as const).map((name) => [
		name,
		Object.getOwnPropertyDescriptor(globalThis, name),
	]),
);

beforeEach(() => {
	captured.length = 0;
	slots = [];
	effects = [];
	cleanups = new Map();
	pushed = [];
	signedIn = false;
	guest = null;
	stored.clear();
	page.visibilityState = 'visible';
	browser.userAgent = IPHONE;
	previewAnswer = () => Response.json({ wgName: 'Altbau', inviterName: 'Mika', memberCount: 1 });
	const stubs = {
		document: page,
		navigator: browser,
		sessionStorage: {
			getItem: (key: string) => stored.get(key) ?? null,
			setItem: (key: string, value: string) => stored.set(key, value),
			removeItem: (key: string) => stored.delete(key),
		},
		fetch: async (url: string, init?: RequestInit) => {
			if (url.endsWith('/preview')) {
				return previewAnswer();
			}
			if (init?.method === 'POST') return Response.json({ member: { id: 'm1' } });
			return Response.json({ wg: { name: 'Altbau', shareCode: 'MTE8PZAT' } });
		},
	};
	for (const [name, value] of Object.entries(stubs)) {
		Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
	}
});

afterEach(() => {
	for (const cleanup of cleanups.values()) cleanup();
	for (const [name, descriptor] of originals) {
		if (descriptor) Object.defineProperty(globalThis, name, descriptor);
		else Reflect.deleteProperty(globalThis, name);
	}
});

test('a guest who opens the link and taps join is counted once for each', async () => {
	const view = await settle();
	assert.equal(view.phase.kind, 'signed-out');
	assert.deepEqual(captured, ['invite_opened']);
	view.joinAsGuest();
	render().joinAsGuest();
	assert.deepEqual(captured, ['invite_opened', 'invite_join_clicked']);
});

test('joining with an account goes from opened over the tap to joined', async () => {
	signedIn = true;
	(await settle()).setName('Mira');
	await render().join();
	assert.deepEqual(captured, ['invite_opened', 'invite_join_clicked', 'wg_joined']);
	assert.deepEqual(pushed, ['/wg/MTE8PZAT']);
});

test('the join tapped before the sign-up finishes by itself and counts once', async () => {
	(await settle()).joinAsGuest();
	slots = [];
	signedIn = true;
	(await settle()).setName('Mira');
	render().joinOnReturn();
	await settle();
	assert.deepEqual(captured, ['invite_opened', 'invite_join_clicked', 'wg_joined']);
	assert.deepEqual(pushed, ['/wg/MTE8PZAT']);
});

test('nobody joins by opening a link: neither a new visit nor one after the join of another link', async () => {
	signedIn = true;
	(await settle()).setName('Mira');
	render().joinOnReturn();
	stored.set('manawg:join-intent', 'another-invite-token01');
	slots = [];
	(await settle()).setName('Mira');
	render().joinOnReturn();
	await settle();
	assert.deepEqual(pushed, []);
});

test('a join tapped more than an hour ago, or stored without a time, is forgotten', async () => {
	signedIn = true;
	for (const value of [`${TOKEN} ${Date.now() - 61 * 60 * 1000}`, TOKEN]) {
		stored.set('manawg:join-intent', value);
		slots = [];
		(await settle()).setName('Mira');
		render().joinOnReturn();
		await settle();
		assert.deepEqual(pushed, []);
		assert.equal(stored.size, 0);
	}
});

test('back from the sign-up without a name, the form waits for the button', async () => {
	(await settle()).joinAsGuest();
	slots = [];
	signedIn = true;
	(await settle()).joinOnReturn();
	await settle();
	assert.deepEqual(pushed, []);
});

test('a tap without a name counts as a tap, and the next try is not a second one', async () => {
	signedIn = true;
	const view = await settle();
	await view.join();
	assert.deepEqual(captured, ['invite_opened', 'invite_join_clicked']);
	view.setName('Mira');
	await render().join();
	assert.deepEqual(captured, ['invite_opened', 'invite_join_clicked', 'wg_joined']);
});

test('a page loaded in the background counts once it is looked at', async () => {
	page.visibilityState = 'hidden';
	await settle();
	page.dispatchEvent(new Event('visibilitychange'));
	assert.deepEqual(captured, []);
	page.visibilityState = 'visible';
	page.dispatchEvent(new Event('visibilitychange'));
	page.dispatchEvent(new Event('visibilitychange'));
	assert.deepEqual(captured, ['invite_opened']);
});

for (const [name, userAgent] of [
	['WhatsApp', 'WhatsApp/2.23.20.0 A'],
	['Telegram', 'TelegramBot (like TwitterBot)'],
	['Slack', 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)'],
	[
		'iMessage',
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0',
	],
] as const) {
	test(`the ${name} link preview does not count as an open`, async () => {
		browser.userAgent = userAgent;
		await settle();
		assert.deepEqual(captured, []);
	});
}

for (const [name, userAgent] of [
	[
		'Telegram',
		'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 Telegram-Android/12.2.0 (Google Pixel 9; Android 15; SDK 35; HIGH)',
	],
	[
		'Facebook',
		'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/540.0.0;FBDV/iPhone17,1]',
	],
] as const) {
	test(`a person in the ${name} in-app browser counts`, async () => {
		browser.userAgent = userAgent;
		await settle();
		assert.deepEqual(captured, ['invite_opened']);
	});
}

for (const [name, answer, preview] of [
	[
		'a whole answer',
		{ wgName: 'Altbau', inviterName: 'Mika', memberCount: 3 },
		['Altbau', 'Mika', 3],
	],
	['no inviter and no count', { wgName: 'Altbau' }, ['Altbau', null, 0]],
	['no flat', { inviterName: 'Mika' }, null],
	['nothing', null, null],
] as const) {
	test(`the invitation shows only what the server names: ${name}`, async () => {
		previewAnswer = () => Response.json(answer);
		const shown = (await settle()).preview;
		assert.deepEqual(shown && [shown.wgName, shown.inviterName, shown.memberCount], preview);
	});
}

test('a preview that fails leaves the join button, a link that is gone does not', async () => {
	previewAnswer = () => new Response(null, { status: 503 });
	assert.equal((await settle()).phase.kind, 'signed-out');
	slots = [];
	previewAnswer = () => new Response(null, { status: 404 });
	assert.equal((await settle()).phase.kind, 'dead');
});

test('a preview from the server is there at the first render, without asking again', async () => {
	guest = { wgName: 'Altbau', inviterName: 'Mika', memberCount: 1 };
	previewAnswer = () => assert.fail('the preview was asked for again');
	const first = render();
	assert.equal(first.phase.kind, 'signed-out');
	assert.equal(first.preview, guest);
	const view = await settle();
	view.joinAsGuest();
	assert.deepEqual(captured, ['invite_opened', 'invite_join_clicked']);
	// Back without signing up: the same visit, not a second open.
	slots = [];
	await settle();
	assert.deepEqual(captured, ['invite_opened', 'invite_join_clicked']);
});
