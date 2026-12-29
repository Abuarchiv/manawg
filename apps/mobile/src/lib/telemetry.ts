/**
 * Screen views, successful writes and errors of the native app, sent with `fetch` and without an SDK.
 * Both are optional: a build without `EXPO_PUBLIC_POSTHOG_KEY` or `EXPO_PUBLIC_SENTRY_DSN`, and any
 * development build, sends nothing. No cookies, no ids of people or flats, no free text and no error
 * messages: every value comes from a fixed list or a checked pattern.
 *
 * Nothing is imported here, so that `node --test` can load it; `_layout.tsx` hands in the device.
 */
const POSTHOG_URL = 'https://eu.i.posthog.com/i/v0/e/';
const FATAL_WAIT_MS = 2000;
const MAX_ERRORS = 20;

export type Device = {
	platform: 'android' | 'ios';
	tablet: boolean;
	locale: string;
	appVersion: string;
	apiUrl: string;
	randomUUID: () => string;
};

type Action = 'create' | 'update' | 'delete' | 'complete';
type Feature = 'expenses' | 'settlement' | 'chores' | 'shopping';
export type FeatureUse = { feature: Feature; action: Action };

const BY_METHOD = { POST: 'create', PATCH: 'update', DELETE: 'delete' } as const;

type Method = keyof typeof BY_METHOD;

/**
 * The writes below `/api/wg/<code>/` that this app makes and that count as using a feature, named as
 * in the web app (`apps/web/src/shared/lib/feature-used.ts`). `*` is one id. A rule without an action
 * takes it from the method.
 */
const WRITES: readonly [string, Feature, Action?][] = [
	['expenses', 'expenses'],
	['expenses/*', 'expenses'],
	['payments/manual', 'settlement'],
	['payments/manual/*', 'settlement'],
	['chores', 'chores'],
	['chores/*', 'chores'],
	['chores/*/complete', 'chores', 'complete'],
	['chores/*/complete/undo', 'chores', 'update'],
	['chores/*/skip', 'chores', 'update'],
	['shopping', 'shopping'],
	['shopping/*', 'shopping'],
];

const matches = (rule: string, path: string[]) => {
	const parts = rule.split('/');
	return parts.length === path.length && parts.every((part, i) => part === '*' || part === path[i]);
};

/** What a successful write used, or null for reads, read receipts, accounts and settings. */
export function featureUse(method: string, path: string, body?: unknown): FeatureUse | null {
	const route = /^\/api\/wg\/[^/]+\/([^?]+)/.exec(path)?.[1];
	if (!route || !(method in BY_METHOD)) return null;
	const parts = route.split('/');
	const rule = WRITES.find(([pattern]) => matches(pattern, parts));
	if (!rule) return null;
	const [pattern, feature, fixed] = rule;
	const ticked =
		pattern === 'shopping/*' &&
		method === 'PATCH' &&
		(body as { bought?: unknown } | undefined)?.bought === true;
	return { feature, action: ticked ? 'complete' : (fixed ?? BY_METHOD[method as Method]) };
}

const SIGN_IN_STEPS: Record<string, string> = {
	'/api/auth/code-request': 'code_request',
	'/api/auth/code-verify': 'code_verify',
	'/api/auth/sign-in': 'password',
};

/** The step to an account or a flat that a successful request completes, named as in the web app. */
export function funnelStep(
	method: string,
	path: string,
	body?: unknown,
	answer?: unknown,
): string | null {
	if (method !== 'POST') return null;
	const { name, inviteToken } = (body ?? {}) as Record<string, unknown>;
	if (path === '/api/wg') return 'wg_created';
	if (/^\/api\/wg\/[^/]+\/members$/.test(path)) return inviteToken ? 'wg_joined' : null;
	const step = SIGN_IN_STEPS[path];
	// Only a registration sends a name along.
	if (step === 'code_request') return name === undefined ? null : 'signup_submitted';
	const { sessionEstablished, passwordPending } = (answer ?? {}) as Record<string, unknown>;
	if (!step || sessionEstablished === false) return null;
	if (step === 'password') return 'login_completed';
	return name !== undefined || passwordPending === true ? 'signup_confirmed' : 'login_completed';
}

/** `['(tabs)', 'chores']` is `/chores`, `['chore', '[id]']` is `/chore/[id]`: file names, never values. */
export function routeTemplate(segments: readonly string[]): string {
	const parts = segments.filter((part) => !/^\(.*\)$/.test(part));
	return parts.every((part) => /^([a-z0-9-]+|\[[A-Za-z]+\])$/.test(part))
		? `/${parts.join('/')}`
		: '/[other]';
}

const ERROR_TYPES = new Set([
	'Error',
	'RangeError',
	'ReferenceError',
	'SyntaxError',
	'TypeError',
	'URIError',
	'EvalError',
	'AggregateError',
	'AbortError',
	'ChunkLoadError',
	'NetworkError',
	'SecurityError',
	'TimeoutError',
]);

const REASONS: readonly [string, RegExp][] = [
	['timeout', /timed? ?out/i],
	['network', /network[ _](request failed|error)|failed to fetch/i],
	['aborted', /\babort(ed)?\b/i],
	['storage-quota', /quota|SQLITE_FULL|disk is full/i],
	['missing-config', /FirebaseApp is not initialized|missing .*config/i],
];

export function errorReason(message: string): string | undefined {
	const react = /Minified React error #(\d{1,4})/.exec(message)?.[1];
	return react ? `react-${react}` : REASONS.find(([, pattern]) => pattern.test(message))?.[0];
}

type Frame = { function: string; filename: string; lineno: number; colno: number };

/** Frames of a Hermes or JavaScriptCore stack, oldest first. Paths shrink to the file name. */
export function stackFrames(stack: string, message = ''): Frame[] {
	const frames: Frame[] = [];
	// The stack starts with the message, which may look like a frame and must not be read as one.
	for (const line of (message ? stack.replace(message, '') : stack).split('\n')) {
		const match =
			/^\s*at (?:(.*?) \()?(?:address at )?([^()]+?):(\d+):(\d+)\)?$/.exec(line) ??
			/^([^@\s]*)@(.+?):(\d+):(\d+)$/.exec(line);
		if (!match) continue;
		const [, name, url = '', lineno, colno] = match;
		const file =
			url
				.split(/\?|\/\/&/)[0]
				?.split('/')
				.pop() ?? '';
		frames.push({
			function: name && /^(new )?[\w$.<>?#[\]]{1,100}$/.test(name) ? name : '?',
			filename: /^[\w.-]{1,80}$/.test(file) ? file : '[other]',
			lineno: Number(lineno),
			colno: Number(colno),
		});
	}
	return frames.slice(0, 50).reverse();
}

/** Type, reason and frames of anything thrown; the message itself stays on the phone. */
export function describeError(error: unknown) {
	const { name, message, stack } = (error ?? {}) as Record<string, unknown>;
	const text = typeof message === 'string' ? message : typeof error === 'string' ? error : '';
	return {
		type: typeof name === 'string' && ERROR_TYPES.has(name) ? name : 'Error',
		reason: errorReason(text),
		frames: typeof stack === 'string' ? stackFrames(stack, text) : [],
	};
}

/** Where envelopes of a DSN go; null for anything that is no DSN. */
export function envelopeUrl(dsn: string): string | null {
	const match = /^(https?:\/\/)([^@/:]+)(?::[^@/]*)?@([^/]+)((?:\/[^/]+)*?)\/(\d+)\/?$/.exec(dsn);
	if (!match) return null;
	const [, scheme, key, host, prefix, project] = match;
	return `${scheme}${host}${prefix}/api/${project}/envelope/?sentry_version=7&sentry_key=${key}`;
}

let device: Device | null = null;
let posthogKey: string | undefined;
let sentryUrl: string | null = null;
let screen = '/';
let submittedFor: unknown;
const reported = new Set<string>();
let sending: Promise<unknown> | undefined;

/** Errors and events must never affect the app, so every send swallows what goes wrong. */
function post(url: string, contentType: string, body: string): Promise<unknown> {
	return fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': contentType },
		credentials: 'omit',
		body,
	}).catch(() => {});
}

const osName = (platform: Device['platform']) => (platform === 'ios' ? 'iOS' : 'Android');

function capture(event: string, properties: Record<string, string> = {}): void {
	if (!device || !posthogKey) return;
	try {
		const { platform, tablet, locale, appVersion, apiUrl } = device;
		void post(
			POSTHOG_URL,
			'application/json',
			JSON.stringify({
				api_key: posthogKey,
				event,
				uuid: device.randomUUID(),
				timestamp: new Date().toISOString(),
				distinct_id: '$posthog_cookieless',
				properties: {
					$cookieless_mode: true,
					$process_person_profile: false,
					$host: apiUrl.replace(/^[a-z]+:\/\//, '').split(/[/:]/)[0],
					$pathname: screen,
					$raw_user_agent: `ManaWG/${appVersion} (${osName(platform)})`,
					$os: osName(platform),
					$device_type: tablet ? 'Tablet' : 'Mobile',
					surface: `${platform}-app`,
					locale,
					app_version: appVersion,
					...properties,
				},
			}),
		);
	} catch {}
}

export function trackScreen(segments: readonly string[]): void {
	screen = routeTemplate(segments);
	capture('$pageview');
}

/** For the switch, after notifications are on; the silent renewal at the start does not count. */
export function trackPushEnabled(): void {
	capture('push_enabled');
}

/** For `api()`, after the server has accepted a write. */
export function trackWrite(method: string, path: string, body?: unknown, answer?: unknown): void {
	// A repeated request with a known idempotency key was counted the first time.
	if ((answer as { duplicate?: unknown } | null | undefined)?.duplicate === true) return;
	const use = featureUse(method, path, body);
	if (use) capture('feature_used', use);
	const step = funnelStep(method, path, body, answer);
	if (!step) return;
	// Another code for the same address belongs to the same registration. The address stays here.
	const address = step === 'signup_submitted' ? (body as { email?: unknown }).email : undefined;
	if (address !== undefined && address === submittedFor) return;
	submittedFor = address;
	capture(step);
}

/** An API error code is lowercase snake case; anything else is not passed on. */
const safeCode = (code: string) => (/^[a-z0-9_]{1,40}$/.test(code) ? code : 'other');

/** For `api()`, after a request has failed; only the ways into an account count. */
export function trackFailure(path: string, code: string): void {
	const step = SIGN_IN_STEPS[path];
	if (step) capture('auth_failed', { step, code: safeCode(code) });
}

/** For an invitation that did not lead into the flat. */
export function trackJoinFailed(code: string): void {
	capture('invite_join_failed', { code: safeCode(code) });
}

/** Sends one error, each kind once per run of the app. Settles when the request has ended. */
export function reportError(error: unknown, fatal = false): Promise<unknown> | undefined {
	if (!device || !sentryUrl) return;
	try {
		const { type, reason, frames } = describeError(error);
		const top = frames[frames.length - 1];
		const signature = `${type} ${reason} ${top?.filename}:${top?.lineno}:${top?.colno}`;
		// A fatal repeat still has to wait for the first report, or it ends the app before that is out.
		if (reported.has(signature) || reported.size >= MAX_ERRORS) return sending;
		reported.add(signature);
		const eventId = device.randomUUID().replaceAll('-', '');
		const timestamp = new Date().toISOString();
		const event = {
			event_id: eventId,
			timestamp,
			platform: 'javascript',
			level: fatal ? 'fatal' : 'error',
			release: `manawg-mobile@${device.appVersion}`,
			environment: 'production',
			tags: {
				os: osName(device.platform),
				surface: `${device.platform}-app`,
				device: device.tablet ? 'Tablet' : 'Mobile',
				...(reason ? { reason } : {}),
			},
			exception: {
				values: [{ type, value: reason ?? '[redacted]', stacktrace: { frames } }],
			},
		};
		// Without `infer_ip`, Sentry would store the sender's address with the event.
		const sdk = {
			name: 'manawg.mobile',
			version: device.appVersion,
			settings: { infer_ip: 'never' },
		};
		sending = post(
			sentryUrl,
			'application/x-sentry-envelope',
			[{ event_id: eventId, sent_at: timestamp, sdk }, { type: 'event' }, { ...event, sdk }]
				.map((item) => JSON.stringify(item))
				.join('\n'),
		);
		return sending;
	} catch {}
}

/** For the error screen of the router. */
export function reportErrorScreen(error: unknown): void {
	capture('error_shown', { boundary: 'root' });
	void reportError(error);
}

type ErrorHandler = (error: unknown, isFatal?: boolean) => void;
type Runtime = {
	ErrorUtils?: {
		getGlobalHandler: () => ErrorHandler;
		setGlobalHandler: (handler: ErrorHandler) => void;
	};
	HermesInternal?: {
		hasPromise?: () => boolean;
		enablePromiseRejectionTracker?: (options: {
			allRejections: boolean;
			onUnhandled: (id: number, rejection: unknown) => void;
		}) => void;
	};
};

function watchErrors(): void {
	const { ErrorUtils, HermesInternal } = globalThis as unknown as Runtime;
	if (ErrorUtils) {
		const previous = ErrorUtils.getGlobalHandler();
		ErrorUtils.setGlobalHandler((error, isFatal) => {
			const sent = reportError(error, isFatal);
			if (!isFatal || !sent) return previous(error, isFatal);
			// The previous handler ends the app on a fatal error, so the report gets a moment first.
			const waited = new Promise((resolve) => setTimeout(resolve, FATAL_WAIT_MS));
			void Promise.race([sent, waited]).then(() => previous(error, isFatal));
		});
	}
	if (HermesInternal?.hasPromise?.()) {
		HermesInternal.enablePromiseRejectionTracker?.({
			allRejections: true,
			onUnhandled: (_id, rejection) => void reportError(rejection),
		});
	}
}

/** Called once at the start of the app. */
export function startTelemetry(current: Device): void {
	if (typeof __DEV__ !== 'undefined' && __DEV__) return;
	posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY?.trim();
	sentryUrl = envelopeUrl(process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() ?? '');
	if (!posthogKey && !sentryUrl) return;
	device = current;
	try {
		if (sentryUrl) watchErrors();
	} catch {}
}
