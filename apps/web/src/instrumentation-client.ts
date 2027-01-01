import { startAnalytics } from '@/shared/lib/analytics';
import { guardTranslatedDom } from '@/shared/lib/translation-guard';

// zod probes `new Function` to speed up parsing; the CSP forbids eval, so the probe would be
// reported as a violation on every page. zod reads this shared object, so setting it here,
// before any app code parses, needs no import.
const zodGlobal = globalThis as { __zod_globalConfig?: { jitless?: boolean } };
zodGlobal.__zod_globalConfig ??= {};
zodGlobal.__zod_globalConfig.jitless = true;

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
	import('@/core/infra/sentry')
		.then(({ initializeSentry }) => initializeSentry())
		.catch(() => {
			// Optional telemetry must never prevent the app from starting.
		});
}

// Before React renders: a translated page must survive React's updates.
guardTranslatedDom();
startAnalytics();

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
if (process.env.NODE_ENV === 'development') {
	for (const variable of [
		...(key ? [] : ['NEXT_PUBLIC_POSTHOG_KEY']),
		...(host ? [] : ['NEXT_PUBLIC_POSTHOG_HOST']),
	]) {
		console.error(
			`${variable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variable} is configured`,
		);
	}
}
