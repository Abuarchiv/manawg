import { z } from 'zod';

const URL_MAX = 2048;
const P256DH_LENGTH = 87;
const AUTH_KEY_LENGTH = 22;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * The push services browsers actually hand out endpoints for. A subscription
 * endpoint is a server-side fetch target: `notification-dispatch.ts` POSTs to
 * whatever is stored here on every WG event, so an unrestricted URL would let
 * any member point the server at an internal address (cloud metadata, an
 * internal service) and trigger the request at will. Same reasoning as
 * `image-url.ts`, which only accepts this app's own image route for the same class of problem.
 *
 * FCM uses one exact host; the others shard across subdomains (Edge's
 * `wns2-*.notify.windows.com`, Apple's regional hosts), so they match by suffix.
 */
const ALLOWED_HOSTS = new Set(['fcm.googleapis.com']);

const ALLOWED_HOST_SUFFIXES = [
	'.notify.windows.com',
	'.push.services.mozilla.com',
	'.push.apple.com',
];

function isAllowedPushEndpoint(url: string): boolean {
	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		return false;
	}
	if (parsed.protocol !== 'https:') return false;
	// `host` includes a port; a push service never needs one, and allowing it
	// would let `fcm.googleapis.com:22` through the hostname check.
	if (parsed.port !== '') return false;

	const host = parsed.hostname.toLowerCase();
	if (ALLOWED_HOSTS.has(host)) return true;
	return ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

/**
 * Only applied when storing a NEW subscription. Unsubscribe deliberately keeps
 * accepting any URL (`storedPushEndpointSchema`), so a client can still delete a row that predates this
 * check.
 */
export const pushEndpointSchema = z
	.string()
	.url()
	.max(URL_MAX)
	.refine(isAllowedPushEndpoint, { message: 'push_endpoint_not_allowed' });

export const pushP256dhSchema = z
	.string()
	.length(P256DH_LENGTH)
	.regex(BASE64URL_PATTERN, 'p256dh_must_be_base64url');

export const pushAuthKeySchema = z
	.string()
	.length(AUTH_KEY_LENGTH)
	.regex(BASE64URL_PATTERN, 'auth_key_must_be_base64url');

const apnsTokenSchema = z.string().regex(/^[0-9a-f]{64,200}$/i, 'push_token_invalid');
const fcmTokenSchema = z.string().regex(/^[\w:-]{100,400}$/, 'push_token_invalid');

const subscribeAction = { action: z.literal('push_subscribe') };

/** A browser (no `transport`, as browsers send it) or a device of the native app. */
export const pushSubscribeSchema = z.discriminatedUnion('transport', [
	z.object({
		...subscribeAction,
		transport: z.literal('web').optional(),
		endpoint: pushEndpointSchema,
		p256dh: pushP256dhSchema,
		authKey: pushAuthKeySchema,
	}),
	z.object({ ...subscribeAction, transport: z.literal('apns'), endpoint: apnsTokenSchema }),
	z.object({ ...subscribeAction, transport: z.literal('fcm'), endpoint: fcmTokenSchema }),
]);

/** Whatever may be stored as `endpoint`, to remove it again. */
export const storedPushEndpointSchema = z.union([
	z.string().url(),
	apnsTokenSchema,
	fcmTokenSchema,
]);
