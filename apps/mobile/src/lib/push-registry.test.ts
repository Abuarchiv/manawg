import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '~/lib/api-errors';
import { createPushRegistry } from '~/lib/push-registry';

const NORTH = { code: 'NORTH', memberId: 'm1' };
const SOUTH = { code: 'SOUTH', memberId: 'm2' };

function phone() {
	const stored = new Map<string, string>();
	const sent: string[] = [];
	/** Called before the server answers. */
	const server = { flats: [NORTH, SOUTH], answer: async (_request: string) => {} };
	const send = (action: string) => async (flat: { memberId: string }, token: string) => {
		const request = `${action} ${flat.memberId} ${token}`;
		await server.answer(request);
		sent.push(request);
	};
	const registry = createPushRegistry({
		readFlats: async () => server.flats,
		storage: {
			getItem: async (key) => stored.get(key) ?? null,
			setItem: async (key, value) => void stored.set(key, value),
			removeItem: async (key) => void stored.delete(key),
		},
		subscribe: send('+'),
		unsubscribe: send('-'),
	});
	return { registry, sent, server, stored };
}

test('a start registers only what is new, and nothing once push was turned off', async () => {
	const { registry, sent } = phone();
	await registry.sync([NORTH], 'a');
	assert.deepEqual(sent, []);
	await registry.turnOn([NORTH], 'a');
	await registry.sync([NORTH], 'a');
	await registry.sync([NORTH, SOUTH], 'a');
	await registry.sync([NORTH, SOUTH], 'b');
	assert.deepEqual(sent, ['+ m1 a', '+ m2 a', '+ m1 b', '+ m2 b']);
	await registry.turnOff();
	await registry.sync([NORTH, SOUTH], 'b');
	assert.deepEqual(sent.slice(4), ['- m1 b', '- m2 b']);
	assert.equal(await registry.token(), null);
});

test('after a sign-out the same account is registered again at its next sign-in', async () => {
	const { registry, sent } = phone();
	await registry.turnOn([NORTH], 'a');
	assert.equal(await registry.token(), 'a');
	await registry.forget();
	assert.equal(await registry.token(), null);
	await registry.sync([NORTH], 'a');
	assert.deepEqual(sent, ['+ m1 a', '+ m1 a']);
});

test('a sign-out while a registration is on its way knows the token and is not undone by it', async () => {
	const { registry, sent, server } = phone();
	server.answer = async () => {
		assert.equal(await registry.token(), 'a');
		await registry.forget();
	};
	await registry.turnOn([NORTH, SOUTH], 'a');
	assert.deepEqual(sent, ['+ m1 a']);
	assert.equal(await registry.token(), null);
});

test('a membership the server has lost is registered again', async () => {
	const { registry, sent } = phone();
	await registry.turnOn([NORTH, SOUTH], 'a');
	await registry.sync([NORTH, SOUTH], 'a', 'm2');
	assert.deepEqual(sent.slice(2), ['+ m2 a']);
});

test('someone moved out of their only flat and taken back in is registered again', async () => {
	const { registry, sent } = phone();
	await registry.turnOn([NORTH], 'a');
	await registry.leaveAll();
	assert.equal(await registry.token(), 'a');
	await registry.sync([NORTH], 'a');
	assert.deepEqual(sent, ['+ m1 a', '+ m1 a']);
	await registry.forget();
	await registry.leaveAll();
	assert.equal(await registry.token(), null);
});

test('the switch stays where it was when the server cannot be reached', async () => {
	const { registry, server } = phone();
	const offline = async () => {
		throw new Error('offline');
	};
	server.answer = offline;
	await assert.rejects(registry.turnOn([NORTH], 'a'));
	assert.equal(await registry.isOn(), false);
	server.answer = async () => {};
	await registry.turnOn([NORTH], 'a');
	server.answer = offline;
	await assert.rejects(registry.turnOff());
	assert.equal(await registry.isOn(), true);
});

test('push can be turned off after a flat has moved the person out or changed its code', async () => {
	const { registry, sent, server } = phone();
	const EAST = { code: 'EAST', memberId: 'm3' };
	await registry.turnOn([NORTH, SOUTH, EAST], 'a');
	server.flats = [NORTH, EAST];
	server.answer = async (request) => {
		if (request.includes('m1')) throw new ApiError(401, 'member_deactivated');
	};
	await registry.turnOff();
	assert.deepEqual(sent.slice(3), ['- m3 a']);
	assert.equal(await registry.isOn(), false);
	assert.equal(await registry.token(), null);
});

test('a phone registered by an app from before the chat is registered once more', async () => {
	const { registry, sent, stored } = phone();
	await registry.turnOn([NORTH], 'a');
	stored.set('manawg:push-registration', JSON.stringify({ token: 'a', members: ['m1'] }));
	await registry.sync([NORTH], 'a');
	await registry.sync([NORTH], 'a');
	assert.deepEqual(sent, ['+ m1 a', '+ m1 a']);
});
