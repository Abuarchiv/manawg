import 'server-only';
import { createHash, createPrivateKey, type KeyObject, sign } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import http2, { type ClientHttp2Session, type SecureClientSessionOptions } from 'node:http2';
import https from 'node:https';
import { text as readText } from 'node:stream/consumers';

/** Direct delivery to the native apps: Apple's APNs over HTTP/2 and Google's FCM v1 over HTTPS. */

export interface NativePushMessage {
	title: string;
	body: string;
	/** Same-origin path the app opens on tap, as in a web push. */
	url: string;
	/** Same-tag notifications replace each other on the device. */
	tag?: string;
	/** Replaces an earlier notification of the same burst and makes no sound. */
	silent?: boolean;
}

export type PushPriority = 'urgent' | 'normal';

const SECONDS_PER_HOUR = 60 * 60;
/**
 * How long a push service keeps an undelivered message. web-push defaults to
 * four weeks, so a phone back online after days got "Termin heute" for a past
 * day. Due-today reminders expire sooner than ordinary activity.
 */
export const PUSH_TTL_SECONDS: Record<PushPriority, number> = {
	urgent: 12 * SECONDS_PER_HOUR,
	normal: 24 * SECONDS_PER_HOUR,
};
/** A push service that does not answer by then is treated as a failed delivery. */
export const PUSH_REQUEST_TIMEOUT_MS = 10_000;
/**
 * Node gives each address of the push service 250 ms to connect before trying the next one; on a
 * host without IPv6 and a slow first packet (Docker Desktop, home servers) every attempt can expire
 * and the push fails with ETIMEDOUT although the service is reachable.
 */
const PUSH_CONNECT_ATTEMPT_MS = 2_000;
/** Carries that limit for Web Push and FCM; `fetch` has no way to set it. */
export const pushAgent = new https.Agent({
	autoSelectFamilyAttemptTimeout: PUSH_CONNECT_ATTEMPT_MS,
});

/** A refused native push. It carries the status and the machine reason, never a token. */
export class NativePushError extends Error {
	override readonly name = 'NativePushError';
	readonly statusCode: number;
	readonly reason: string | undefined;
	constructor(statusCode: number, reason: string | undefined) {
		super('native push refused');
		this.statusCode = statusCode;
		this.reason = reason;
	}
}

function env(name: string): string {
	return process.env[name]?.trim() ?? '';
}

function signedJwt(
	header: object,
	claims: object,
	key: KeyObject,
	options: { dsaEncoding?: 'ieee-p1363' } = {},
): string {
	const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
	const input = `${part(header)}.${part(claims)}`;
	return `${input}.${sign('sha256', Buffer.from(input), { key, ...options }).toString('base64url')}`;
}

// ---- APNs ------------------------------------------------------------------

const APNS_DEFAULT_HOST = 'api.push.apple.com';
const APNS_TOPIC = 'com.manawg.app';
/** Apple refuses tokens older than an hour and new ones more often than every 20 minutes. */
const APNS_JWT_LIFETIME_MS = 40 * 60 * 1000;
const APNS_IDLE_MS = 5 * 60 * 1000;

let apnsJwt: { value: string; issuedAt: number } | null = null;
let apnsSession: ClientHttp2Session | null = null;
/**
 * Whether Apple has accepted a push of this process. Host, key and topic are right then, so a refused
 * token is the fault of the token; before that it can be our own setup, which would cost every device.
 */
let apnsWorks = false;

function apnsAuthorization(): string {
	const now = Date.now();
	if (!apnsJwt || now - apnsJwt.issuedAt >= APNS_JWT_LIFETIME_MS) {
		const key = createPrivateKey(Buffer.from(env('APNS_PRIVATE_KEY'), 'base64'));
		const value = signedJwt(
			{ alg: 'ES256', kid: env('APNS_KEY_ID') },
			{ iss: env('APNS_TEAM_ID'), iat: Math.floor(now / 1000) },
			key,
			{ dsaEncoding: 'ieee-p1363' },
		);
		apnsJwt = { value, issuedAt: now };
	}
	return `bearer ${apnsJwt.value}`;
}

/** A request without an answer gets the code of a lost connection, so it is sent again on a new one. */
function unanswered(code: 'ECONNRESET' | 'ETIMEDOUT'): Error {
	return Object.assign(new Error('APNs did not answer'), { code });
}

/** Apple expects one long-lived connection, not one per push. */
function apnsConnection(): ClientHttp2Session {
	if (apnsSession && !apnsSession.closed && !apnsSession.destroyed) return apnsSession;
	const session = http2.connect(`https://${env('APNS_HOST') || APNS_DEFAULT_HOST}`, {
		// Reaches the socket like every connect option; only the http2 types leave it out.
		autoSelectFamilyAttemptTimeout: PUSH_CONNECT_ATTEMPT_MS,
	} as SecureClientSessionOptions);
	// Every open request reports the failure itself; without a listener it would crash the process.
	session.on('error', () => undefined);
	session.setTimeout(APNS_IDLE_MS, () => session.close());
	session.unref();
	apnsSession = session;
	return session;
}

/** 'gone' only for a device that can never be reached: any other refusal can be our own setup. */
export async function sendApns(
	token: string,
	message: NativePushMessage,
	priority: PushPriority,
): Promise<'sent' | 'gone'> {
	const authorization = apnsAuthorization();
	const session = apnsConnection();
	const { status, text } = await new Promise<{ status: number; text: string }>(
		(resolve, reject) => {
			const request = session.request({
				':method': 'POST',
				':path': `/3/device/${token}`,
				authorization,
				'apns-topic': APNS_TOPIC,
				'apns-push-type': 'alert',
				'apns-priority': '10',
				'apns-expiration': String(Math.floor(Date.now() / 1000) + PUSH_TTL_SECONDS[priority]),
				// Apple allows 64 bytes; a tag with two ids is longer, its hash fits exactly.
				...(message.tag
					? { 'apns-collapse-id': createHash('sha256').update(message.tag).digest('hex') }
					: {}),
			});
			let answer = 0;
			let body = '';
			request.setEncoding('utf8');
			request.on('response', (headers) => {
				answer = headers[':status'] ?? 0;
			});
			request.on('data', (chunk: string) => {
				body += chunk;
			});
			request.on('end', () => {
				// A connection that closes without an error ends its open requests like answered ones.
				if (answer === 0) reject(unanswered('ECONNRESET'));
				else resolve({ status: answer, text: body });
			});
			request.on('error', reject);
			request.on('close', () => reject(unanswered('ECONNRESET')));
			// The connection may be dead without either side knowing, so the next attempt opens a new one.
			request.setTimeout(PUSH_REQUEST_TIMEOUT_MS, () => {
				reject(unanswered('ETIMEDOUT'));
				session.destroy();
			});
			request.end(
				JSON.stringify({
					aps: {
						alert: { title: message.title, body: message.body },
						...(message.silent ? {} : { sound: 'default' }),
					},
					body: { url: message.url },
				}),
			);
		},
	);
	if (status === 200) {
		apnsWorks = true;
		return 'sent';
	}
	const reason = stringAt(parseJson(text), 'reason');
	if (status === 410 && (reason === 'Unregistered' || reason === 'ExpiredToken')) return 'gone';
	if (apnsWorks && (reason === 'BadDeviceToken' || reason === 'DeviceTokenNotForTopic')) {
		return 'gone';
	}
	if (status === 403) apnsJwt = null;
	throw new NativePushError(status, reason);
}

// ---- FCM -------------------------------------------------------------------

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const FCM_CHANNEL = 'default';
/** Android decides sound per channel, so a silent replacement needs one of its own in the app. */
const FCM_QUIET_CHANNEL = 'quiet';
const FCM_TOKEN_MARGIN_MS = 5 * 60 * 1000;

/** The same for Google as `apnsWorks`: the project is the one of our app. */
let fcmWorks = false;
let fcmAccess: { token: Promise<string>; expiresAt: number } | null = null;

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

function stringAt(value: unknown, key: string): string | undefined {
	const found = value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
	return typeof found === 'string' ? found : undefined;
}

function serviceAccount(): { projectId: string; clientEmail: string; privateKey: string } {
	// A JSON parse error quotes its input, which holds the private key here.
	const account = parseJson(Buffer.from(env('FCM_SERVICE_ACCOUNT'), 'base64').toString('utf8'));
	const projectId = stringAt(account, 'project_id');
	const clientEmail = stringAt(account, 'client_email');
	const privateKey = stringAt(account, 'private_key');
	if (!projectId || !clientEmail || !privateKey) {
		throw new Error('FCM_SERVICE_ACCOUNT is not a base64-encoded service account');
	}
	return { projectId, clientEmail, privateKey };
}

async function post(
	url: string,
	headers: Record<string, string>,
	body: string,
): Promise<{ status: number; text: string }> {
	const response = await new Promise<IncomingMessage>((resolve, reject) => {
		const signal = AbortSignal.timeout(PUSH_REQUEST_TIMEOUT_MS);
		https
			.request(url, { method: 'POST', headers, agent: pushAgent, signal }, resolve)
			.on('error', reject)
			.end(body);
	});
	return { status: response.statusCode ?? 0, text: await readText(response) };
}

async function requestAccessToken(clientEmail: string, privateKey: string): Promise<string> {
	const iat = Math.floor(Date.now() / 1000);
	const assertion = signedJwt(
		{ alg: 'RS256', typ: 'JWT' },
		{ iss: clientEmail, scope: FCM_SCOPE, aud: GOOGLE_TOKEN_URL, iat, exp: iat + SECONDS_PER_HOUR },
		createPrivateKey(privateKey),
	);
	const { status, text } = await post(
		GOOGLE_TOKEN_URL,
		{ 'content-type': 'application/x-www-form-urlencoded' },
		new URLSearchParams({
			grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
			assertion,
		}).toString(),
	);
	const answer = parseJson(text);
	const token = stringAt(answer, 'access_token');
	if (status !== 200 || !token) {
		throw new NativePushError(status, stringAt(answer, 'error'));
	}
	return token;
}

/** One token for the whole fan-out: concurrent pushes wait for the same request. */
async function fcmAccessToken(clientEmail: string, privateKey: string): Promise<string> {
	if (!fcmAccess || Date.now() >= fcmAccess.expiresAt) {
		// Google issues them for an hour.
		fcmAccess = {
			token: requestAccessToken(clientEmail, privateKey),
			expiresAt: Date.now() + SECONDS_PER_HOUR * 1000 - FCM_TOKEN_MARGIN_MS,
		};
	}
	const current = fcmAccess;
	try {
		return await current.token;
	} catch (err) {
		if (fcmAccess === current) fcmAccess = null;
		throw err;
	}
}

/** The FCM code (`UNREGISTERED`) sits in the details; the status alone also covers a wrong project. */
function fcmErrorCode(text: string): string | undefined {
	const error = (parseJson(text) as { error?: { status?: unknown; details?: unknown } } | null)
		?.error;
	const details = Array.isArray(error?.details) ? error.details : [];
	const code = details.map((detail) => stringAt(detail, 'errorCode')).find(Boolean);
	return code ?? stringAt(error, 'status');
}

/** `INVALID_ARGUMENT` stands for any mistake in the request; only the message names the token. */
function isTokenInvalid(text: string): boolean {
	const error = (parseJson(text) as { error?: unknown } | null)?.error;
	return (
		stringAt(error, 'status') === 'INVALID_ARGUMENT' &&
		/registration token/i.test(stringAt(error, 'message') ?? '')
	);
}

/** 'gone' only for a device that can never be reached, as with `sendApns`. */
export async function sendFcm(
	token: string,
	message: NativePushMessage,
	priority: PushPriority,
): Promise<'sent' | 'gone'> {
	const { projectId, clientEmail, privateKey } = serviceAccount();
	const accessToken = await fcmAccessToken(clientEmail, privateKey);
	const { status, text } = await post(
		`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`,
		{ authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
		JSON.stringify({
			message: {
				token,
				// Data only, in the shape expo-notifications shows on its own, so a tap reaches the app.
				data: {
					title: message.title,
					message: message.body,
					body: JSON.stringify({ url: message.url }),
					channelId: message.silent ? FCM_QUIET_CHANNEL : FCM_CHANNEL,
					...(message.tag ? { tag: message.tag } : {}),
				},
				// A data message of normal priority waits until the phone wakes up.
				android: { priority: 'HIGH', ttl: `${PUSH_TTL_SECONDS[priority]}s` },
			},
		}),
	);
	if (status === 200) {
		fcmWorks = true;
		return 'sent';
	}
	const reason = fcmErrorCode(text);
	if (status === 404 && reason === 'UNREGISTERED') return 'gone';
	if (fcmWorks && (reason === 'SENDER_ID_MISMATCH' || isTokenInvalid(text))) return 'gone';
	if (status === 401) fcmAccess = null;
	throw new NativePushError(status, reason);
}
