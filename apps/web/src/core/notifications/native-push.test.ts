import assert from 'node:assert/strict';
import { createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import { createServer } from 'node:http';
import http2, { type IncomingHttpHeaders } from 'node:http2';
import https from 'node:https';
import { type AddressInfo, connect as connectSocket, type Socket } from 'node:net';
import { text as readText } from 'node:stream/consumers';
import { after, before, beforeEach, mock, test } from 'node:test';
import { applyEnv } from '../../../tests/support/env';

// Real requests and real signatures against local servers in the place of Apple and Google; only the
// database is faked.

let rows: Record<string, unknown>[] = [];
let deleted = 0;
const pushSubscriptions = { __table: 'push_subscriptions' };
mock.module('@/core/db', {
	namedExports: {
		pushSubscriptions,
		wgMembers: { __table: 'wg_members' },
		db: {
			select: () => ({ from: () => ({ where: async () => rows }) }),
			delete: () => ({
				where: async () => {
					deleted += 1;
				},
			}),
		},
	},
});
const logged: string[] = [];
mock.module('@/core/infra/observability', {
	namedExports: {
		logApiError: (label: string, err: unknown) => logged.push(`${label} ${String(err)}`),
	},
});

const { sendApns, sendFcm, NativePushError } = await import('./native-push');
const { sendPush } = await import('./send-push');

const apnsKey = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const googleKey = generateKeyPairSync('rsa', { modulusLength: 2048 });
const base64 = (text: string) => Buffer.from(text).toString('base64');
const restoreEnv = applyEnv({
	APNS_PRIVATE_KEY: base64(String(apnsKey.privateKey.export({ type: 'pkcs8', format: 'pem' }))),
	APNS_KEY_ID: 'KEY1234567',
	APNS_TEAM_ID: 'TEAM123456',
	APNS_HOST: undefined,
	FCM_SERVICE_ACCOUNT: base64(
		JSON.stringify({
			project_id: 'demo',
			client_email: 'push@demo.example.test',
			private_key: googleKey.privateKey.export({ type: 'pkcs8', format: 'pem' }),
		}),
	),
	NEXT_PUBLIC_VAPID_PUBLIC_KEY: undefined,
	VAPID_PRIVATE_KEY: undefined,
	VAPID_SUBJECT: undefined,
});

const apple = { status: 200, reason: '', closing: 0 };
const sockets = new Set<Socket>();
const received: { headers: IncomingHttpHeaders; body: Record<string, unknown> }[] = [];
const connected: string[] = [];
const server = http2.createServer();
server.on('connection', (socket) => sockets.add(socket));
server.on('stream', (stream, headers) => {
	if (apple.closing > 0) {
		apple.closing -= 1;
		for (const socket of sockets) socket.end();
		return;
	}
	let body = '';
	stream.setEncoding('utf8');
	stream.on('data', (chunk: string) => {
		body += chunk;
	});
	stream.on('end', () => {
		received.push({ headers, body: JSON.parse(body) });
		stream.respond({ ':status': apple.status });
		stream.end(apple.reason ? JSON.stringify({ reason: apple.reason }) : undefined);
	});
});

const google = {
	status: 200,
	error: {} as object,
	tokenRequests: [] as URLSearchParams[],
	sent: [] as { message: Record<string, unknown> }[],
};
// Connections to Google end at this plain HTTP server; everything above the socket stays real.
const googleServer = createServer(async (req, res) => {
	const body = await readText(req);
	const answer = (status: number, json: object) => res.writeHead(status).end(JSON.stringify(json));
	const url = `https://${req.headers.host}${req.url}`;
	if (url === 'https://oauth2.googleapis.com/token') {
		google.tokenRequests.push(new URLSearchParams(body));
		answer(200, { access_token: 'access', expires_in: 3599 });
		return;
	}
	assert.equal(url, 'https://fcm.googleapis.com/v1/projects/demo/messages:send');
	assert.equal(req.headers.authorization, 'Bearer access');
	google.sent.push(JSON.parse(body));
	answer(google.status, google.status === 200 ? { name: 'id' } : { error: google.error });
});
const connectTimeouts: unknown[] = [];
mock.method(
	https.Agent.prototype,
	'createConnection',
	(options: { autoSelectFamilyAttemptTimeout?: number }) => {
		connectTimeouts.push(options.autoSelectFamilyAttemptTimeout);
		return connectSocket((googleServer.address() as AddressInfo).port, '127.0.0.1');
	},
);

before(async () => {
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	await new Promise<void>((resolve) => googleServer.listen(0, '127.0.0.1', resolve));
	const { port } = server.address() as AddressInfo;
	const connect = http2.connect;
	mock.method(http2, 'connect', (authority: string) => {
		connected.push(authority);
		return connect(`http://127.0.0.1:${port}`);
	});
});
after(() => {
	restoreEnv();
	for (const socket of sockets) socket.destroy();
	server.close();
	googleServer.close();
});
beforeEach(() => {
	Object.assign(apple, { status: 200, reason: '', closing: 0 });
	Object.assign(google, { status: 200, error: {}, sent: [] });
	received.length = 0;
	logged.length = 0;
	rows = [];
	deleted = 0;
});

const message = { title: 'Title', body: 'Text', url: '/wg/ABC/expenses?highlight=1' };
const device = (transport: 'apns' | 'fcm', createdAt = new Date(0)) => ({
	id: `row-${transport}`,
	transport,
	endpoint: `${transport}-device-token`,
	p256dh: null,
	authKey: null,
	createdAt,
});
const unregistered = {
	code: 404,
	status: 'NOT_FOUND',
	details: [
		{ '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode: 'UNREGISTERED' },
	],
};
const jwtParts = (jwt: string) => {
	const [header = '', claims = '', signature = ''] = jwt.split('.');
	const read = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString());
	return {
		header: read(header),
		claims: read(claims),
		signed: Buffer.from(`${header}.${claims}`),
		signature: Buffer.from(signature, 'base64url'),
	};
};

const invalidToken = {
	status: 'INVALID_ARGUMENT',
	message: 'The registration token is not a valid FCM registration token',
};

/** How many devices of the member are removed after this answer. */
async function removedAfter(transport: 'apns' | 'fcm', status: number, answer: string | object) {
	if (typeof answer === 'string') Object.assign(apple, { status, reason: answer });
	else Object.assign(google, { status, error: answer });
	rows = [device(transport)];
	deleted = 0;
	const { sent, failures } = await sendPush('member-1', 'expense.created', message, 'normal');
	assert.equal(sent, 0);
	assert.equal(failures.length, 1 - deleted);
	if (deleted === 0) assert.ok(failures[0] instanceof NativePushError);
	return deleted;
}

// Has to stay the first test: the later ones deliver, and that proves the setup right.
test('a setup that has never delivered costs no device', async () => {
	assert.equal(await removedAfter('apns', 400, 'BadDeviceToken'), 0);
	assert.equal(await removedAfter('apns', 400, 'DeviceTokenNotForTopic'), 0);
	assert.equal(await removedAfter('fcm', 403, { status: 'SENDER_ID_MISMATCH' }), 0);
	assert.equal(await removedAfter('fcm', 400, invalidToken), 0);
});

test('APNs gets a signed alert with the link, over one shared connection', async () => {
	const tag = `shopping:${'a'.repeat(36)}:${'b'.repeat(36)}:123`;
	assert.equal(await sendApns('abc', { ...message, tag }, 'normal'), 'sent');
	assert.equal(await sendApns('abc', { ...message, silent: true }, 'urgent'), 'sent');
	assert.deepEqual(connected, ['https://api.push.apple.com']);
	const [first, second] = received;
	assert.equal(first?.headers[':path'], '/3/device/abc');
	assert.equal(first?.headers['apns-topic'], 'com.manawg.app');
	assert.match(String(first?.headers['apns-collapse-id']), /^[0-9a-f]{64}$/);
	assert.deepEqual(first?.body, {
		aps: { alert: { title: 'Title', body: 'Text' }, sound: 'default' },
		body: { url: message.url },
	});
	assert.deepEqual(second?.body.aps, { alert: { title: 'Title', body: 'Text' } });
	const jwt = jwtParts(String(first?.headers.authorization).replace('bearer ', ''));
	assert.deepEqual(jwt.header, { alg: 'ES256', kid: 'KEY1234567' });
	assert.equal(jwt.claims.iss, 'TEAM123456');
	const key = createPublicKey(apnsKey.publicKey.export({ type: 'spki', format: 'pem' }));
	assert.ok(verify('sha256', jwt.signed, { key, dsaEncoding: 'ieee-p1363' }, jwt.signature));
	assert.equal(first?.headers.authorization, second?.headers.authorization, 'the token is reused');
});

test('FCM gets a data message under one access token for the whole fan-out', async () => {
	await Promise.all([
		sendFcm('one', { ...message, tag: 't' }, 'normal'),
		sendFcm('two', message, 'urgent'),
	]);
	assert.equal(google.tokenRequests.length, 1);
	assert.deepEqual(new Set(connectTimeouts), new Set([2_000]));
	const jwt = jwtParts(google.tokenRequests[0]?.get('assertion') ?? '');
	assert.equal(jwt.claims.iss, 'push@demo.example.test');
	assert.ok(verify('sha256', jwt.signed, googleKey.publicKey, jwt.signature));
	assert.deepEqual(google.sent[0]?.message, {
		token: 'one',
		data: {
			title: 'Title',
			message: 'Text',
			body: JSON.stringify({ url: message.url }),
			channelId: 'default',
			tag: 't',
		},
		android: { priority: 'HIGH', ttl: '86400s' },
	});
});

test('a token that can never work again removes its device, any other refusal does not', async () => {
	await sendApns('works', message, 'normal');
	await sendFcm('works', message, 'normal');
	for (const [status, reason, removed] of [
		[410, 'Unregistered', 1],
		[410, 'ExpiredToken', 1],
		[400, 'BadDeviceToken', 1],
		[400, 'DeviceTokenNotForTopic', 1],
		[400, 'PayloadEmpty', 0],
		[403, 'InvalidProviderToken', 0],
		[404, 'BadPath', 0],
	] as const) {
		assert.equal(await removedAfter('apns', status, reason), removed, `${status} ${reason}`);
	}
	assert.ok(logged.some((line) => line.includes('apns push failed status:400')));
	for (const [status, error, removed] of [
		[404, unregistered, 1],
		[400, invalidToken, 1],
		[403, { status: 'SENDER_ID_MISMATCH' }, 1],
		[404, { status: 'NOT_FOUND' }, 0],
		[403, { status: 'PERMISSION_DENIED' }, 0],
		[400, { status: 'INVALID_ARGUMENT', message: 'Android message is too big' }, 0],
	] as const) {
		assert.equal(await removedAfter('fcm', status, error), removed, JSON.stringify(error));
	}
	assert.ok(!logged.join().includes('device-token'), 'device tokens never reach the log');
});

test('a push caught by a closing APNs connection is sent again on a new one', async () => {
	rows = [device('apns')];
	apple.closing = 1;
	const opened = connected.length;
	assert.deepEqual(await sendPush('member-1', 'expense.created', message, 'normal'), {
		sent: 1,
		failures: [],
	});
	assert.ok(connected.length > opened, 'over a new connection');
	assert.equal(received.length, 1);
});

test('a device that registered a moment ago is not removed', async () => {
	Object.assign(apple, { status: 410, reason: 'Unregistered' });
	rows = [device('apns', new Date())];
	const { failures } = await sendPush('member-1', 'expense.created', message, 'normal');
	assert.equal(failures.length, 1);
	assert.equal(deleted, 0);
});

test('a broken service account names the variable, never its content', async () => {
	const restore = applyEnv({ FCM_SERVICE_ACCOUNT: base64('{"private_key": "secret" oops') });
	try {
		await assert.rejects(sendFcm('one', message, 'normal'), (err: Error) => {
			assert.match(err.message, /FCM_SERVICE_ACCOUNT/);
			assert.ok(!err.message.includes('secret'));
			return true;
		});
	} finally {
		restore();
	}
});

test('pinboard, calendar and supplies are not sent to native devices', async () => {
	rows = [device('apns'), device('fcm')];
	for (const event of ['announcement.posted', 'event.created', 'inventory.low_stock'] as const) {
		assert.deepEqual(await sendPush('member-1', event, message, 'normal'), {
			sent: 0,
			failures: [],
		});
	}
	assert.equal(received.length + google.sent.length, 0);
	assert.equal((await sendPush('member-1', 'member.joined', message, 'normal')).sent, 2);
});

test('chat, noticeboard and calendar reach only the apps that have a screen for them', async () => {
	const reached = async (userAgent: string | null) => {
		rows = [{ ...device('fcm'), userAgent }];
		const events = [
			'chat.message',
			'announcement.posted',
			'event.upcoming',
			'expense.created',
		] as const;
		const sent: string[] = [];
		for (const event of events)
			if ((await sendPush('member-1', event, message, 'normal')).sent) sent.push(event);
		return sent;
	};
	assert.deepEqual(await reached(null), ['expense.created']);
	assert.deepEqual(await reached('ManaWG/1 CFNetwork'), ['expense.created']);
	assert.deepEqual(await reached('ManaWG (chat)'), ['chat.message', 'expense.created']);
	assert.deepEqual(await reached('ManaWG (chat board)'), [
		'chat.message',
		'announcement.posted',
		'expense.created',
	]);
	assert.deepEqual(await reached('ManaWG (chat board calendar)'), [
		'chat.message',
		'announcement.posted',
		'event.upcoming',
		'expense.created',
	]);
});

test('without its keys a transport is skipped and its devices stay', async () => {
	const restore = applyEnv({ APNS_KEY_ID: '', FCM_SERVICE_ACCOUNT: '' });
	try {
		rows = [device('apns'), device('fcm')];
		assert.deepEqual(await sendPush('member-1', 'expense.created', message, 'normal'), {
			sent: 0,
			failures: [],
		});
		assert.equal(deleted, 0);
	} finally {
		restore();
	}
});

test('later entries of a shopping burst replace the first one without a sound', async () => {
	rows = [device('apns'), device('fcm')];
	const send = (tag: string) =>
		sendPush('member-1', 'shopping.added', { ...message, tag }, 'normal');
	for (const tag of ['shopping:wg:me:1', 'shopping:wg:me:1', 'shopping:wg:me:2']) await send(tag);
	const sounds = received.map(({ body }) => 'sound' in (body.aps as object));
	assert.deepEqual(sounds, [true, false, true]);
	const channels = google.sent.map(
		({ message: { data } }) => (data as { channelId: string }).channelId,
	);
	assert.deepEqual(channels, ['default', 'quiet', 'default']);
});
