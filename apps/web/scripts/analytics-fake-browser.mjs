// A browser just big enough for the analytics privacy check: it loads the client entry as it
// ships and records what would be sent.
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from 'esbuild';

// The browser entry as it ships, plus the two functions product code calls. Sentry is stubbed.
const bundle = await build({
	stdin: {
		contents: `import './instrumentation-client';
			import posthog, { recordWebVital } from './shared/lib/analytics';
			globalThis.analytics = { capture: posthog.capture, recordWebVital };`,
		resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
		loader: 'ts',
	},
	bundle: true,
	write: false,
	format: 'iife',
	tsconfig: fileURLToPath(new URL('../tsconfig.json', import.meta.url)),
	plugins: [
		{
			name: 'stub-sentry',
			setup(builder) {
				builder.onResolve({ filter: /core\/infra\/sentry$/ }, () => ({
					path: 'sentry',
					namespace: 'stub',
				}));
				builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
					contents: 'export function initializeSentry() {}',
				}));
			},
		},
	],
});
const compiled = bundle.outputFiles[0].text;

export const secret = 'private-household-content';
export const uuid = '12345678-1234-4234-8234-123456789abc';
export const userAgent =
	'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

/** Runs the client entry in a fake browser and records every request body it sends. */
export function run(env, { location = {}, navigator = {}, referrer = '', blocked = false } = {}) {
	const sent = [];
	const listeners = {};
	const window = {
		location: {
			hostname: 'app.manawg.com',
			pathname: `/wg/${secret}/expenses`,
			search: '',
			...location,
		},
		matchMedia: () => ({ matches: false }),
		addEventListener: (type, listener) => {
			listeners[type] = [...(listeners[type] ?? []), listener];
		},
	};
	const navigate = (_state, _title, url) => {
		if (url) window.location.pathname = new URL(url, 'https://app.manawg.com').pathname;
	};
	window.history = { pushState: navigate, replaceState: navigate };
	const document = {
		referrer,
		visibilityState: 'visible',
		documentElement: { lang: 'en-GB', className: '' },
		querySelector: () => null,
	};
	const context = {
		window,
		document,
		URL,
		URLSearchParams,
		navigator: {
			userAgent,
			maxTouchPoints: 5,
			webdriver: false,
			sendBeacon(url, body) {
				if (blocked) throw new Error('provider blocked');
				sent.push({ url, ...JSON.parse(body) });
				return true;
			},
			...navigator,
		},
		crypto: { randomUUID: () => uuid },
		process: { env },
		console: { warn() {}, error() {} },
	};
	vm.runInNewContext(compiled, context, { timeout: 1000 });
	const emit = (type) => {
		for (const listener of listeners[type] ?? []) listener();
	};
	return { sent, window, document, emit, ...context.analytics };
}
