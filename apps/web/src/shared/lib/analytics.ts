/**
 * Cookieless product analytics, sent straight to PostHog's capture endpoint: no SDK, no cookies,
 * no browser storage, no person profiles. Every event is built here from fixed values only, and
 * nothing is sent without `NEXT_PUBLIC_POSTHOG_KEY` and the EU host.
 */
import { clientContext, isAutomated } from '@/shared/lib/client-context';

const EU_HOST = 'https://eu.i.posthog.com';

/** The activation and funnel steps; they also name where the visit came from. */
const CONVERSION_EVENTS = [
	'wg_created',
	'wg_joined',
	'signup_started',
	'signup_form_used',
	'google_started',
	'auth_failed',
	'signup_submitted',
	'signup_confirmed',
	'login_completed',
	'invite_opened',
	'invite_join_clicked',
	'invite_join_failed',
	'first_expense_created',
	'first_shopping_item_added',
	'first_chore_completed',
	'invite_card_shown',
	'invite_card_shared',
	'solo_invite_shared',
	'invite_card_dismissed',
	'invite_step_shown',
	'invite_step_shared',
	'invite_step_skipped',
	'invite_sheet_shared',
	'invite_share_cancelled',
];
/** Everything that may leave the browser. */
const EVENTS = new Set([
	...CONVERSION_EVENTS,
	'$pageview',
	'$web_vitals',
	'feature_used',
	'error_shown',
	'pwa_installed',
	'push_enabled',
	'prompt_step',
]);

type CaptureProperties = Record<string, unknown>;

/** A value matching `pattern`, else `fallback`. */
function checked(value: unknown, pattern: RegExp, fallback?: string): string | undefined {
	return typeof value === 'string' && pattern.test(value) ? value : fallback;
}

/** The only properties an event may bring along, each checked against its own list or pattern. */
function eventProperties(event: string, given: CaptureProperties): CaptureProperties {
	switch (event) {
		case 'invite_join_failed':
			// An API error code (`invite_expired`, `name_taken`, ...) is lowercase snake case.
			return { code: checked(given.code, /^[a-z0-9_]{1,40}$/, 'other') };
		case 'auth_failed':
			return {
				step: checked(given.step, /^(google|callback|code_request|code_verify|password)$/),
				code: checked(given.code, /^[a-z0-9_]{1,40}$/, 'other'),
			};
		case 'solo_invite_shared':
		case 'invite_sheet_shared':
			return { method: checked(given.method, /^(share|copy)$/, 'copy') };
		case 'invite_card_shared':
		case 'invite_step_shared':
			return { method: checked(given.method, /^(share|copy|whatsapp|qr)$/, 'copy') };
		case 'feature_used':
			return {
				feature: checked(
					given.feature,
					/^(expenses|settlement|recurring|chores|shopping|supplies|pinboard|chat|calendar|import)$/,
				),
				action: checked(given.action, /^(create|update|delete|complete)$/),
			};
		case 'prompt_step':
			return {
				prompt: checked(given.prompt, /^(push|install)$/),
				step: checked(given.step, /^(shown|opened|accepted|dismissed|blocked)$/),
			};
		case 'error_shown':
			return { boundary: checked(given.boundary, /^(global|root|wg-[a-z]{1,16})$/) };
		case '$web_vitals':
			return Object.fromEntries(
				['LCP', 'CLS', 'INP', 'FCP'].flatMap((name) => {
					const key = `$web_vitals_${name}_value`;
					const value = given[key];
					return typeof value === 'number' && Number.isFinite(value) ? [[key, value]] : [];
				}),
			);
		default:
			return {};
	}
}

/**
 * The page path with WG codes and invite tokens replaced by their route parameter, so page
 * views show which screens are used without carrying anything that identifies a household.
 * Paths outside the plain lowercase route charset (for example a mistyped URL) collapse to one value.
 */
function routeTemplate(pathname: string): string {
	const template = pathname
		.replace(/^\/wg\/[^/]+/, '/wg/[code]')
		.replace(/^\/invite\/[^/]+/, '/invite/[token]');
	return /^(\/([a-z0-9-]+|\[code\]|\[token\])){0,4}\/?$/.test(template) ? template : '/[other]';
}

/** Where the events go, or null on a deployment or client that must not count. */
function target(): { key: string; url: string } | null {
	const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
	if (
		!key ||
		process.env.NEXT_PUBLIC_POSTHOG_HOST !== EU_HOST ||
		typeof window === 'undefined' ||
		// Local builds (e2e, `next start`), preview deployments and automated browsers.
		process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT === 'preview' ||
		['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) ||
		isAutomated()
	)
		return null;
	return { key, url: `${EU_HOST}/i/v0/e/` };
}

/** Domain of an external referrer and our own campaign tags; read once, kept in memory only. */
function readSource(): CaptureProperties {
	const source: CaptureProperties = {};
	try {
		const host = new URL(document.referrer).hostname;
		// Coming back from the Google sign-in is no visit from Google.
		if (host && host !== window.location.hostname && !host.startsWith('accounts.google.'))
			source.$referring_domain = host;
	} catch {
		// No referrer.
	}
	const params = new URLSearchParams(window.location.search);
	for (const name of ['utm_source', 'utm_medium', 'ref']) {
		const value = checked(params.get(name), /^[A-Za-z0-9._-]{1,40}$/);
		if (value) source[name] = value;
	}
	return source;
}

let entrySource: CaptureProperties | undefined;
let pageViewed = false;

function capture(event: string, properties: CaptureProperties = {}, pathname?: string): void {
	try {
		const to = target();
		if (!to || !EVENTS.has(event)) return;
		entrySource ??= readSource();
		const withSource = event === '$pageview' ? !pageViewed : CONVERSION_EVENTS.includes(event);
		if (event === '$pageview') pageViewed = true;
		const { browser, os, device, surface, locale } = clientContext();
		navigator.sendBeacon(
			to.url,
			JSON.stringify({
				api_key: to.key,
				event,
				uuid: crypto.randomUUID(),
				timestamp: new Date().toISOString(),
				distinct_id: '$posthog_cookieless',
				properties: {
					$cookieless_mode: true,
					$process_person_profile: false,
					$host: window.location.hostname,
					$pathname: routeTemplate(pathname ?? window.location.pathname),
					$raw_user_agent: navigator.userAgent,
					$browser: browser,
					$os: os,
					$device_type: device,
					surface,
					locale,
					app_version: checked(process.env.NEXT_PUBLIC_APP_VERSION, /^\d+\.\d+\.\d+[\w.+-]*$/),
					...(withSource ? entrySource : {}),
					...eventProperties(event, properties),
				},
			}),
		);
	} catch {
		// Analytics must never affect the product flow.
	}
}

// Values of the page load that is open; sent once, when the page is first hidden.
const vitals: Record<string, number> = {};
let vitalsSent = false;
let loadPath = '';

/** A measurement from `useReportWebVitals`; CLS is a ratio, the others are milliseconds. */
export function recordWebVital({
	name,
	value,
	navigationType,
}: {
	name: string;
	value: number;
	navigationType?: string;
}): void {
	if (navigationType === 'soft-navigation' || !/^(LCP|CLS|INP|FCP)$/.test(name)) return;
	vitals[`$web_vitals_${name}_value`] =
		name === 'CLS' ? Math.round(value * 1000) / 1000 : Math.round(value);
}

/** One `$pageview` for the first load and each change of path, plus the page's own events. */
export function startAnalytics(): void {
	try {
		if (!target()) return;
		entrySource ??= readSource();
		loadPath = window.location.pathname;
		let lastPath = loadPath;
		const pageview = () => {
			if (window.location.pathname === lastPath) return;
			lastPath = window.location.pathname;
			capture('$pageview');
		};
		for (const method of ['pushState', 'replaceState'] as const) {
			const original = window.history[method];
			window.history[method] = function (this: History, ...args: Parameters<History['pushState']>) {
				original.apply(this, args);
				pageview();
			};
		}
		window.addEventListener('popstate', pageview);
		window.addEventListener('appinstalled', () => capture('pwa_installed'));
		// On `window` and not capturing, so it runs after the listeners that report the last values.
		window.addEventListener('visibilitychange', () => {
			if (document.visibilityState !== 'hidden' || vitalsSent || !Object.keys(vitals).length)
				return;
			vitalsSent = true;
			capture('$web_vitals', vitals, loadPath);
		});
		capture('$pageview');
	} catch {
		// Analytics must never affect the product flow.
	}
}

const posthog = {
	capture(event: string, properties?: CaptureProperties): void {
		capture(event, properties);
	},
};

export default posthog;
