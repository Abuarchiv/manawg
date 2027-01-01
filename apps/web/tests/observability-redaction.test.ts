import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { mock, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { format } from 'node:util';
import { contentSecurityPolicy } from '../src/core/infra/security-headers.ts';
import { deferred } from './support/deferred.ts';
import { applyEnv, withEnv } from './support/env.ts';

// The envelope test drives the browser SDK; @sentry/browser is only reachable through
// @sentry/nextjs, which pins the version the app ships.
const browserSentryPath = createRequire(import.meta.resolve('@sentry/nextjs')).resolve(
	'@sentry/browser',
);
const browserSentryModule = await import(pathToFileURL(browserSentryPath).href);
// biome-ignore lint/suspicious/noExplicitAny: serialized envelope payload, read by path
type SentryEventBody = Record<string, any>;

interface BrowserSentry {
	init(options: unknown): unknown;
	captureEvent(event: unknown): unknown;
	flush(timeout: number): Promise<boolean>;
	isInitialized(): boolean;
	close(timeout: number): Promise<boolean>;
}
const browserSentry = (browserSentryModule.default ?? browserSentryModule) as BrowserSentry;
const envelopes: Array<[unknown, Array<[{ type: string }, Record<string, unknown>]>]> = [];
// `sdk.onInit` observes (and replaces) Sentry.init for the entrypoint tests; without it the
// browser SDK initializes against a recording transport.
const sdk = { onInit: null as null | ((options: Record<string, unknown>) => void) };
const capturedTags: Record<string, string>[] = [];
mock.module('@sentry/nextjs', {
	namedExports: {
		init: (options: Record<string, unknown>) => {
			if (sdk.onInit) return sdk.onInit(options);
			return browserSentry.init({
				...options,
				transport: () => ({
					send(envelope: never) {
						envelopes.push(envelope);
						return Promise.resolve({ statusCode: 200 });
					},
					flush: () => Promise.resolve(true),
				}),
			} as never);
		},
		captureException(_error: unknown, hint?: { tags?: Record<string, string> }) {
			capturedTags.push(hint?.tags ?? {});
		},
		logger: { error() {} },
	},
});

// Loaded up front so the client entrypoint's lazy import resolves from the module cache.
const sentryWrapper = await import('../src/core/infra/sentry.ts');
const { captureException } = await import('../src/core/infra/observability.ts');

test('Sentry CSP allows only the configured HTTPS DSN origin', () => {
	withEnv({ NEXT_PUBLIC_SENTRY_DSN: 'https://public-key@o123.ingest.de.sentry.io/1' }, () => {
		const connectSource =
			contentSecurityPolicy('sentry-csp-test').match(/connect-src [^;]+/)?.[0] ?? '';
		assert.ok(connectSource.split(/\s+/).includes('https://o123.ingest.de.sentry.io'));
		assert.doesNotMatch(connectSource, /https:\/\/\*\.ingest\.de\.sentry\.io/);
		assert.doesNotMatch(connectSource, /public-key|\/1(?:\s|$)/);
	});
});

test('Sentry strips personal data and WG codes from error events', async () => {
	const { sanitizeSentryEvent, sanitizeSentryBreadcrumb } = await import(
		'../src/core/infra/sentry-privacy.ts'
	);
	const event = sanitizeSentryEvent({
		user: { id: 'member-1', email: 'alice@example.com' },
		request: {
			method: 'GET',
			url: 'https://manawg.com/wg/private-code/expenses?invite=secret',
			headers: { cookie: 'secret' },
			data: { amount: 200 },
		},
		message: 'alice@example.com',
		exception: { values: [{ type: 'Private-group-code', value: 'expense for Alice' }] },
		extra: { name: 'Alice' },
		contexts: {
			trace: { trace_id: 'trace-id', span_id: 'span-id', data: 'member-email@example.com' },
			user: { id: 'member-1' },
		},
		tags: { boundary: 'root', memberId: 'private-code' },
		transaction: 'GET /wg/private-code/expenses?tab=all',
	});

	assert.deepEqual(event.user, { geo: {} });
	assert.deepEqual(event.request, {
		method: 'GET',
		url: 'https://manawg.com/wg/[redacted]/expenses',
	});
	assert.equal(event.message, undefined);
	assert.equal(event.exception?.values?.[0]?.value, '[redacted]');
	assert.equal(event.exception?.values?.[0]?.type, 'Error');
	assert.equal(event.extra, undefined);
	assert.deepEqual(event.contexts, {
		trace: { trace_id: 'trace-id', span_id: 'span-id' },
	});
	assert.deepEqual(event.tags, { boundary: 'root' });
	assert.equal(event.transaction, 'GET /wg/[redacted]/expenses');
	assert.equal(sanitizeSentryBreadcrumb({ category: 'ui', message: 'clicked Alice' }), null);
	const navigationBreadcrumb = sanitizeSentryBreadcrumb({
		category: 'navigation',
		message: 'Private household title',
		data: { from: '/wg/private-code/home?invite=secret', body: 'private' },
	});
	assert.equal(navigationBreadcrumb?.data?.from, '/wg/[redacted]/home');
	assert.equal(navigationBreadcrumb?.data?.body, undefined);
	assert.equal(navigationBreadcrumb?.message, undefined);

	for (const endpoint of [
		'https://fcm.googleapis.com/fcm/send/dA1:APA91bDevice',
		'https://web.push.apple.com/QOyl-Device',
		'https://updates.push.services.mozilla.com/wpush/v2/Device',
	]) {
		const request = sanitizeSentryBreadcrumb({ category: 'http', data: { url: endpoint } });
		assert.equal(request?.data?.url, new URL(endpoint).origin);
	}

	const calendarUrl =
		'https://manawg.com/api/calendar/calendar-id/calendar-token?download=private#fragment';
	assert.equal(
		sanitizeSentryEvent({ request: { url: calendarUrl } }).request?.url,
		'https://manawg.com/api/calendar/[redacted]/[redacted]',
	);
	assert.equal(
		sanitizeSentryEvent({ transaction: 'GET /api/calendar/calendar-id/calendar-token?secret' })
			.transaction,
		'GET /api/calendar/[redacted]/[redacted]',
	);

	for (const path of ['/invite/', '/api/wg/invites/']) {
		assert.equal(
			sanitizeSentryEvent({ request: { url: `https://manawg.com${path}aB3_-xYz09aB3_-xYz09kQ` } })
				.request?.url,
			`https://manawg.com${path}[redacted]`,
		);
	}

	const signedUpload = sanitizeSentryBreadcrumb({
		category: 'fetch',
		data: {
			url: 'https://bucket.s3.eu-central-1.amazonaws.com/manawg/wg-private-id/expense/private-file.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=private&X-Amz-Signature=private',
		},
	});
	assert.equal(
		signedUpload?.data?.url,
		'https://bucket.s3.eu-central-1.amazonaws.com/manawg/[redacted]/expense/[redacted]',
	);
	const signedSupabaseUpload = sanitizeSentryBreadcrumb({
		category: 'fetch',
		data: {
			url: 'https://project.supabase.co/storage/v1/object/upload/sign/private-bucket/manawg/private-wg-id/expense/private-file.jpg?token=private-upload-token',
		},
	});
	assert.equal(
		signedSupabaseUpload?.data?.url,
		'https://project.supabase.co/storage/v1/object/upload/sign/[redacted]',
	);
});

let clientEntryRuns = 0;
/**
 * Evaluates the client entrypoint afresh: its work happens at module load, driven by the env.
 * The env stays in place until `settled()` resolves, because the optional import reads it later.
 */
async function runInstrumentationClient(env: Record<string, string | undefined>) {
	const restore = applyEnv({ NODE_ENV: 'production', NEXT_PUBLIC_SENTRY_DSN: undefined, ...env });
	const initialized = deferred<void>();
	const onInit = sdk.onInit;
	sdk.onInit = (options) => {
		try {
			onInit?.(options);
		} finally {
			initialized.resolve();
		}
	};
	clientEntryRuns += 1;
	await import(`../src/instrumentation-client.ts?run=${clientEntryRuns}`);
	return {
		settled: async () => {
			try {
				if (env.NEXT_PUBLIC_SENTRY_DSN) await initialized.promise;
			} finally {
				sdk.onInit = onInit;
				restore();
			}
		},
	};
}

test('instrumentation loads the Sentry chunk only when a DSN is configured', async () => {
	const calls: string[] = [];
	sdk.onInit = () => {
		calls.push('initializeSentry');
	};

	await (await runInstrumentationClient({})).settled();
	assert.deepEqual(calls, []);

	await (
		await runInstrumentationClient({
			NEXT_PUBLIC_SENTRY_DSN: 'https://public@o123.ingest.sentry.io/1',
		})
	).settled();
	assert.deepEqual(calls, ['initializeSentry']);
});

const ENVELOPE_TEST_ENV = {
	NEXT_PUBLIC_SENTRY_DSN: 'https://public@o123.ingest.sentry.io/1',
	NEXT_PUBLIC_SENTRY_ENVIRONMENT: 'test',
	NEXT_PUBLIC_SENTRY_RELEASE: 'observability-envelope-test',
};

test('pinned Sentry SDK envelopes omit inferred IPs and automatic sessions', () =>
	withEnv(ENVELOPE_TEST_ENV, async () => {
		const browserGlobals = [
			'window',
			'document',
			'location',
			'history',
			'navigator',
			'fetch',
			'addEventListener',
			'removeEventListener',
		];
		const oldGlobals = new Map(
			browserGlobals.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
		);
		const setGlobal = (key: string, value: unknown) =>
			Object.defineProperty(globalThis, key, {
				configurable: true,
				enumerable: true,
				writable: true,
				value,
			});
		const document = {
			visibilityState: 'hidden',
			hidden: true,
			referrer: '',
			getElementById: () => null,
			querySelector: () => null,
			addEventListener() {},
			removeEventListener() {},
		};
		Object.assign(globalThis, {
			addEventListener() {},
			removeEventListener() {},
			location: {
				href: 'https://manawg.com/',
				origin: 'https://manawg.com',
				hostname: 'manawg.com',
				pathname: '/',
			},
			history: { pushState() {}, replaceState() {} },
		});
		setGlobal('window', globalThis);
		setGlobal('document', document);
		setGlobal('navigator', { userAgent: 'Sentry test browser', language: 'de-DE' });
		let networkCalls = 0;
		setGlobal('fetch', () => {
			networkCalls += 1;
			throw new Error('network disabled in test');
		});

		envelopes.length = 0;
		sdk.onInit = null;
		try {
			sentryWrapper.initializeSentry();
			browserSentry.captureEvent({
				user: { id: 'private-member-id', email: 'alice@example.com' },
				message: 'private event message',
				exception: { values: [{ type: 'PrivateError', value: 'private exception body' }] },
				request: {
					method: 'GET',
					url: 'https://manawg.com/api/calendar/private-calendar-id/private-bearer-token?download=private-query',
					headers: { authorization: 'Bearer private-bearer-token', cookie: 'private-cookie' },
					data: { email: 'alice@example.com' },
				},
				contexts: {
					trace: { trace_id: 'trace-id', span_id: 'span-id', data: 'private span attributes' },
					user: { id: 'private-member-id' },
				},
				breadcrumbs: [
					{
						category: 'fetch',
						data: {
							url: 'https://bucket.s3.eu-central-1.amazonaws.com/manawg/private-wg-id/expense/private-object.jpg?X-Amz-Signature=private-signature',
						},
						message: 'private upload',
					},
					{
						category: 'fetch',
						data: {
							url: 'https://project.supabase.co/storage/v1/object/upload/sign/private-bucket/manawg/private-supabase-wg/expense/private-supabase-object.jpg?token=private-supabase-token',
						},
					},
				],
			} as never);
			await browserSentry.flush(1000);

			assert.ok(envelopes.length > 0);
			const items = envelopes.flatMap(([, envelopeItems]) => envelopeItems);
			assert.equal(
				items.some(([header]) => header.type === 'session'),
				false,
			);
			const event = items.find(([header]) => header.type === 'event')?.[1] as
				| SentryEventBody
				| undefined;
			assert.ok(event);
			assert.equal(event.sdk?.settings?.infer_ip, 'never');
			assert.deepEqual((event as { user?: unknown }).user, { geo: {} }, 'no city from the address');
			assert.deepEqual(event.request, {
				method: 'GET',
				url: 'https://manawg.com/api/calendar/[redacted]/[redacted]',
			});
			assert.deepEqual(event.contexts, { trace: { trace_id: 'trace-id', span_id: 'span-id' } });
			assert.equal(event.exception?.values?.[0]?.value, '[redacted]');
			assert.equal(
				event.breadcrumbs?.[0]?.data?.url,
				'https://bucket.s3.eu-central-1.amazonaws.com/manawg/[redacted]/expense/[redacted]',
			);
			assert.equal(
				event.breadcrumbs?.[1]?.data?.url,
				'https://project.supabase.co/storage/v1/object/upload/sign/[redacted]',
			);
			const serialized = JSON.stringify(envelopes);
			for (const secret of [
				'private-member-id',
				'alice@example.com',
				'private event message',
				'private exception body',
				'private-calendar-id',
				'private-bearer-token',
				'private-query',
				'private-cookie',
				'private-wg-id',
				'private-object.jpg',
				'private-signature',
				'private-bucket',
				'private-supabase-wg',
				'private-supabase-object.jpg',
				'private-supabase-token',
				'private span attributes',
			]) {
				assert.equal(serialized.includes(secret), false, `envelope retained ${secret}`);
			}
			assert.equal(networkCalls, 0);
		} finally {
			if (browserSentry.isInitialized()) await browserSentry.close(1000);
			for (const [key, descriptor] of oldGlobals) {
				if (descriptor) Object.defineProperty(globalThis, key, descriptor);
				else Reflect.deleteProperty(globalThis, key);
			}
		}
	}));

test('custom Error.name values are reduced to a trusted error type', () => {
	const calls: unknown[][] = [];
	const original = console.error;
	console.error = (...args: unknown[]) => calls.push(args);
	try {
		const custom = new Error('provider payload');
		custom.name = 'privateDbPassword123';
		captureException(custom);
		captureException(new TypeError('another provider payload'));

		assert.equal(calls[0]?.[1], 'Error');
		assert.equal(calls[1]?.[1], 'TypeError');
		assert.equal(JSON.stringify(calls).includes('privateDbPassword123'), false);
	} finally {
		console.error = original;
	}
});

test('a failed web push reaches Sentry with its status and Apple reason as tags, never the endpoint', async () => {
	const { sanitizeSentryEvent } = await import('../src/core/infra/sentry-privacy.ts');
	const original = console.error;
	console.error = () => {};
	try {
		const failure = Object.assign(new Error('Received unexpected response code'), {
			name: 'WebPushError',
			statusCode: 403,
			body: '{"reason":"BadJwtToken"}',
			endpoint: 'https://web.push.apple.com/secret-device-token',
		});
		capturedTags.length = 0;
		captureException(failure);
		assert.deepEqual(capturedTags[0], { pushStatus: '403', pushReason: 'BadJwtToken' });
		assert.deepEqual(sanitizeSentryEvent({ tags: capturedTags[0] ?? {} }).tags, capturedTags[0]);

		capturedTags.length = 0;
		captureException(
			Object.assign(failure, { statusCode: 99_999, body: '{"reason":"device-123"}' }),
		);
		captureException(new Error('plain failure'));
		assert.deepEqual(capturedTags, [{}, {}]);
	} finally {
		console.error = original;
	}
});

test('server request errors name the route template and omit the concrete path', async () => {
	const { onRequestError } = await import('../src/instrumentation.ts');
	const calls: unknown[][] = [];
	const original = console.error;
	console.error = (...args: unknown[]) => calls.push(args);
	try {
		await onRequestError(
			new TypeError('provider payload'),
			{ path: '/wg/abc123/expenses?x=1', method: 'GET' },
			{ routePath: '/wg/[code]/expenses' },
		);

		const line = format(...(calls[0] ?? []));
		assert.ok(line.includes('/wg/[code]/expenses'));
		assert.ok(!line.includes('abc123'));
		assert.ok(!line.includes('x=1'));
		assert.ok(!line.includes('provider payload'));
	} finally {
		console.error = original;
	}
});

test('a route path that is not a plain template is not logged', () => {
	const calls: unknown[][] = [];
	const original = console.error;
	console.error = (...args: unknown[]) => calls.push(args);
	try {
		captureException(new Error('x'), { routePath: '/wg/abc 123?token=secret' });
		captureException(new Error('x'), { routePath: 'wg/[code]' });
		captureException(new Error('x'), { routePath: '/wg/ABC123/expenses' });
		captureException(new Error('x'), { routePath: `/${'a'.repeat(200)}` });

		assert.equal(JSON.stringify(calls).includes('routePath'), false);
	} finally {
		console.error = original;
	}
});

test('a route template is kept up to 160 characters and rejected beyond that', () => {
	const calls: unknown[][] = [];
	const original = console.error;
	console.error = (...args: unknown[]) => calls.push(args);
	try {
		const kept = `/${'a'.repeat(159)}`;
		captureException(new Error('x'), { routePath: kept });
		captureException(new Error('x'), { routePath: `${kept}a` });

		assert.equal(kept.length, 160);
		assert.ok(JSON.stringify(calls[0]).includes(kept));
		assert.equal(JSON.stringify(calls[1]).includes('routePath'), false);
	} finally {
		console.error = original;
	}
});

test('idempotency cache failures never log a push endpoint or provider error', async () => {
	const secret = 'privatePushEndpointToken123';
	const calls: string[] = [];
	const originalError = console.error;
	const originalWarn = console.warn;
	console.error = (...args: unknown[]) => calls.push(format(...args));
	console.warn = (...args: unknown[]) => calls.push(format(...args));
	mock.module('@/core/db', {
		namedExports: {
			db: {
				delete: () => {
					throw new Error(secret);
				},
			},
			idempotencyResponses: {},
		},
	});
	try {
		const { releaseClaimedResponse } = await import('../src/core/db/claimed-response.ts');
		const released = await releaseClaimedResponse(
			`push_subscribe:https://push.example/${secret}`,
			secret,
			new Date(),
		);
		assert.equal(released, false);
		assert.ok(calls.length > 0);
		assert.equal(JSON.stringify(calls).includes(secret), false);
	} finally {
		console.error = originalError;
		console.warn = originalWarn;
	}
});

test('client entrypoint does not load Sentry without a configured DSN', async () => {
	const loads: string[] = [];
	sdk.onInit = () => {
		loads.push('loaded');
	};
	await (await runInstrumentationClient({})).settled();
	assert.deepEqual(loads, []);
});

test('client entrypoint initializes Sentry once lazily and tolerates a failed optional import', async () => {
	const calls: string[] = [];
	sdk.onInit = () => {
		calls.push('initialized');
	};
	const run = await runInstrumentationClient({
		NEXT_PUBLIC_SENTRY_DSN: 'https://public-key@o123.ingest.de.sentry.io/1',
	});
	assert.deepEqual(calls, []);
	await run.settled();
	assert.deepEqual(calls, ['initialized']);

	const failedLoads: string[] = [];
	sdk.onInit = () => {
		failedLoads.push('loaded');
		throw new Error('optional Sentry unavailable');
	};
	const failedRun = await runInstrumentationClient({ NEXT_PUBLIC_SENTRY_DSN: 'configured' });
	assert.deepEqual(failedLoads, []);
	await failedRun.settled();
	assert.deepEqual(failedLoads, ['loaded']);
});

test('Vercel config loads the public Sentry config wrapper', async () => {
	const nextConfig = await withEnv(
		{
			VERCEL: '1',
			VERCEL_ENV: 'preview',
			NODE_ENV: 'production',
			SENTRY_ORG: 'fixture-org',
			SENTRY_PROJECT: 'fixture-project',
			SENTRY_AUTH_TOKEN: 'fixture-only-not-a-credential',
		},
		() => import('../next.config.ts'),
	);
	assert.equal(typeof nextConfig.default?.headers, 'function');
	assert.equal(nextConfig.default?.poweredByHeader, false);
});

// Reads the error boundary components themselves (non-executable here): each must declare a
// boundary tag that the Sentry tag filter keeps.
test('every route error boundary tag survives Sentry tag filtering', async () => {
	const { SAFE_TAG_VALUES } = await import('../src/core/infra/sentry-privacy.ts');
	const appDir = fileURLToPath(new URL('../src/app', import.meta.url));
	const boundaryFiles = readdirSync(appDir, { recursive: true }).filter((file) =>
		/(^|[/\\])(global-)?error\.tsx$/.test(String(file)),
	);
	assert.ok(boundaryFiles.length > 0);
	for (const file of boundaryFiles) {
		const source = readFileSync(path.join(appDir, String(file)), 'utf8');
		const tag = source.match(/boundary(?:="|: ')([a-z-]+)/)?.[1];
		assert.ok(tag, `${file} has no boundary tag`);
		assert.ok(SAFE_TAG_VALUES.boundary?.has(tag), `${file}: boundary "${tag}" is not allowed`);
	}
});

// An `action` value missing from the allowlist is dropped without a warning, so the issue
// loses the only hint at which call site failed.
test('every captureException action tag survives Sentry tag filtering', async () => {
	const { SAFE_TAG_VALUES } = await import('../src/core/infra/sentry-privacy.ts');
	const srcDir = fileURLToPath(new URL('../src', import.meta.url));
	const actions = readdirSync(srcDir, { recursive: true })
		.filter((file) => /\.tsx?$/.test(String(file)) && !/\.test\./.test(String(file)))
		.flatMap((file) => {
			const source = readFileSync(path.join(srcDir, String(file)), 'utf8');
			return [...source.matchAll(/captureException\([^;]*?action: '([^']+)'/g)].map(
				(m) => m[1] ?? '',
			);
		});
	assert.ok(actions.length > 0);
	for (const action of actions) {
		assert.ok(SAFE_TAG_VALUES.action?.has(action), `action "${action}" is not allowed`);
	}
});

// The other fixed-value context keys: each list must cover every value the code can pass.
test('notification events, offline pages and dashboard query labels survive tag filtering', async () => {
	const { SAFE_TAG_VALUES } = await import('../src/core/infra/sentry-privacy.ts');
	const src = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
	const union = src('core/notifications/notifications.ts').match(
		/export type NotificationEvent =([^;]+);/,
	)?.[1];
	const events = [...(union ?? '').matchAll(/'([a-z_.]+)'/g)].map((m) => m[1] ?? '');
	assert.ok(events.length > 0);
	assert.deepEqual([...(SAFE_TAG_VALUES.event ?? [])].sort(), events.sort());

	const labels = [
		...src('composition/dashboard-queries.ts').matchAll(/withFallback\(\s*'([^']+)'/g),
	].map((m) => m[1] ?? '');
	assert.ok(labels.length > 0);
	for (const label of labels) assert.ok(SAFE_TAG_VALUES.query?.has(label), label);

	const featuresDir = fileURLToPath(new URL('../src/features', import.meta.url));
	const pages = readdirSync(featuresDir, { recursive: true })
		.filter((file) => /\.tsx?$/.test(String(file)))
		.flatMap((file) => {
			const source = readFileSync(path.join(featuresDir, String(file)), 'utf8');
			return [...source.matchAll(/offline: \{[^}]*?page: '([a-z-]+)'/g)].map((m) => m[1] ?? '');
		});
	assert.ok(pages.length > 0);
	for (const page of pages) assert.ok(SAFE_TAG_VALUES.page?.has(page), page);
});

test('an error is described by fixed words and codes, through causes and aggregates', async () => {
	const { diagnose } = await import('../src/core/infra/error-reason.ts');
	const failed = (cause: unknown) =>
		new Error('Failed query: select * from wg_members where id = $1', { cause });
	const coded = (message: string, code: string) => Object.assign(new Error(message), { code });

	assert.deepEqual(diagnose(failed(coded('duplicate key value', '23505'))), {
		reason: 'db-constraint',
		dbCode: '23505',
	});
	assert.deepEqual(diagnose(failed(coded('password authentication failed', '28P01'))), {
		reason: 'db-auth',
		dbCode: '28P01',
	});
	assert.deepEqual(diagnose(coded('current transaction is aborted', '25P02')), {
		reason: 'db-other',
		dbCode: '25P02',
	});
	assert.deepEqual(diagnose(coded('Tenant or user not found', 'XX000')), {
		reason: 'db-auth',
		dbCode: 'XX000',
	});
	assert.deepEqual(diagnose(failed(coded('connect ECONNREFUSED 10.0.0.1', 'ECONNREFUSED'))), {
		reason: 'db-connection',
		sysCode: 'ECONNREFUSED',
	});
	assert.deepEqual(diagnose(new AggregateError([coded('write EPIPE', 'EPIPE')], '')), {
		sysCode: 'EPIPE',
	});
	for (const [message, reason] of [
		['Failed query: select 1', 'db-other'],
		['Failed to fetch dynamically imported module: https://x/y.js', 'chunk-load'],
		['Failed to register a ServiceWorker for scope', 'sw-register'],
		['Minified React error #418; visit https://react.dev/errors/418', 'react-418'],
		["Hydration failed because the server rendered HTML didn't match", 'hydration'],
		["Failed to execute 'insertBefore' on 'Node': not a child of this node.", 'dom-mutation'],
		['The operation timed out.', 'timeout'],
		['Load failed', 'network'],
		['Alice owes Bob 12 euros', undefined],
	]) {
		assert.equal(diagnose(new Error(message)).reason, reason, message);
	}
	assert.equal(diagnose(undefined).reason, undefined);
});

test('the reason replaces the redacted message and becomes a tag', async () => {
	const { beforeSendError, sanitizeSentryEvent } = await import(
		'../src/core/infra/sentry-privacy.ts'
	);
	const cause = Object.assign(new Error('duplicate key value for alice@example.com'), {
		code: '23505',
	});
	const event = sanitizeSentryEvent<Record<string, unknown>>(
		{
			exception: {
				values: [
					{ type: 'Error', value: cause.message },
					{ type: 'Error', value: 'Failed query: insert into alice' },
				],
			},
			tags: { dbCode: 'alice', reason: 'alice', sysCode: 'alice' },
		},
		{ originalException: new Error('Failed query: insert into alice', { cause }) },
	);
	assert.deepEqual(event.tags, { reason: 'db-constraint', dbCode: '23505' });
	assert.deepEqual(event.fingerprint, ['{{ default }}', 'db-constraint']);
	assert.doesNotMatch(JSON.stringify(event), /alice/);

	// With frames Sentry groups by itself; an unknown message stays redacted.
	const framed = sanitizeSentryEvent<Record<string, unknown>>({
		exception: {
			values: [{ type: 'Error', value: 'private words', stacktrace: { frames: [{}] } }],
		},
	});
	assert.deepEqual(framed.exception, {
		values: [{ type: 'Error', value: '[redacted]', stacktrace: { frames: [{}] } }],
	});
	assert.equal(framed.fingerprint, undefined);

	const blocked = new Error('Service Worker registration blocked by Playwright');
	assert.equal(beforeSendError({}, { originalException: blocked }), null);
});

test('transactions keep route, method, status and parametrised SQL, nothing else', async () => {
	const { sanitizeTransaction, tracesSampler } = await import(
		'../src/core/infra/sentry-tracing.ts'
	);
	const transaction = {
		type: 'transaction',
		transaction: 'GET /wg/private-code/expenses?invite=private',
		request: { url: 'https://app.example/wg/private-code', headers: { cookie: 'private' } },
		user: { ip_address: '10.0.0.1' },
		tags: { code: 'private' },
		sdkProcessingMetadata: { dynamicSamplingContext: { transaction: 'private' } },
		contexts: {
			trace: {
				trace_id: 't',
				span_id: 'root',
				data: {
					'http.request.method': 'GET',
					'http.response.status_code': 200,
					'next.route': '/wg/[code]/expenses',
					'http.target': '/wg/private-code/expenses?invite=private',
					'user_agent.original': 'private agent',
					'client.address': '10.0.0.1',
				},
			},
		},
		spans: [
			{
				span_id: 'db',
				op: 'db',
				description: "select * from wg where code = 'private' and id = $1 limit 1",
				data: { 'db.system.name': 'postgresql', 'db.query.parameter.0': 'private' },
			},
			{
				span_id: 'out',
				op: 'http.client',
				description: 'GET https://project.example/rest/private?code=private',
				data: {
					'http.request.method': 'GET',
					'url.full': 'https://project.example/rest/private?code=private',
				},
			},
		],
	};
	const clean = sanitizeTransaction<Record<string, unknown>>(transaction);
	const text = JSON.stringify(clean);
	assert.doesNotMatch(text, /private|10\.0\.0\.1/);
	assert.equal(clean?.transaction, 'GET /wg/[code]/expenses');
	assert.match(text, /select \* from wg where code = \? and id = \$1 limit \?/);
	assert.match(text, /GET https:\/\/project\.example"/);
	assert.match(text, /"http\.response\.status_code":200/);

	// The proxy and static responses have no route template; their paths are concrete.
	assert.equal(
		sanitizeTransaction({
			transaction: 'middleware GET',
			contexts: { trace: { data: { 'http.target': '/wg/private-code' } } },
		}),
		null,
	);

	assert.equal(tracesSampler({ name: 'GET /api/health' }), 0);
	assert.equal(tracesSampler({ name: 'GET', attributes: { 'http.target': '/api/health' } }), 0);
	assert.equal(tracesSampler({ name: 'GET /api/wg/[code]' }), 0.2);
});

test('stack frames lose page addresses but keep the script paths source maps need', async () => {
	const { sanitizeSentryEvent } = await import('../src/core/infra/sentry-privacy.ts');
	const chunk = 'https://app.example.org/_next/static/chunks/app/wg/%5Bcode%5D/page.js';
	const frames = [
		{ filename: '/wg/ABC123?token=secret', abs_path: 'https://app.example.org/invite/s3cr3t#x' },
		{ filename: `${chunk}?dpl=1`, abs_path: chunk },
	];
	sanitizeSentryEvent({ exception: { values: [{ type: 'Error', stacktrace: { frames } }] } });
	assert.deepEqual(frames, [
		{ filename: '/wg/[redacted]', abs_path: 'https://app.example.org/invite/[redacted]' },
		{ filename: chunk, abs_path: chunk },
	]);
});

test('every route of the app passes as a tag, an address with a code or token does not', async () => {
	const { isSafeTag } = await import('../src/core/infra/sentry-privacy.ts');
	const app = fileURLToPath(new URL('../src/app', import.meta.url));
	for (const file of readdirSync(app, { recursive: true, encoding: 'utf8' })) {
		if (!/(^|\/)(page|route)\.tsx?$/.test(file)) continue;
		const route = `/${file.replace(/\.tsx?$/, '')}`;
		assert.ok(isSafeTag('routePath', route), route);
	}
	for (const path of ['/wg/ABC123/expenses', '/invite/x9Kd', '/api/wg/7f7b7e14-ae2a']) {
		assert.equal(isSafeTag('routePath', path), false, path);
	}
});

test('a label with an address, even a masked one, does not reach Sentry', async (t) => {
	const Sentry = await import('@sentry/nextjs');
	const { logApiError } = await import('../src/core/infra/observability.ts');
	t.mock.method(console, 'error', () => {});
	const sent = t.mock.method(Sentry.logger, 'error', () => {});
	logApiError('[mail] welcome to l***@example.org failed', new Error('x'));
	logApiError('[mail] welcome failed', new Error('x'));
	const labels = sent.mock.calls.map((call) => (call.arguments[1] as { label: string }).label);
	assert.deepEqual(labels, ['[redacted]', '[mail] welcome failed']);
});
