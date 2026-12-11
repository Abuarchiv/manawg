import * as Sentry from '@sentry/nextjs';
import { sanitizeSentryBreadcrumb, sanitizeSentryEvent } from './sentry-privacy';

type Integration = { name: string };

// Release health (sessions) is not collected; the privacy policy promises no session data.
const SESSION_INTEGRATIONS = new Set(['BrowserSession', 'ProcessSession']);

/** `overrides` replace the default integration with the same name. */
export function initializeSentry(overrides: Integration[] = []): void {
	const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
	if (!dsn) return;

	try {
		Sentry.init({
			dsn,
			environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
			release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,
			dataCollection: { userInfo: false },
			integrations: (integrations) =>
				integrations
					.filter(
						({ name }) =>
							!SESSION_INTEGRATIONS.has(name) && !overrides.some((o) => o.name === name),
					)
					.concat(overrides as typeof integrations),
			beforeSend: sanitizeSentryEvent,
			beforeBreadcrumb: sanitizeSentryBreadcrumb,
		});
	} catch {
		// Optional telemetry must never prevent the app from starting.
	}
}

export function captureSentryException(error: unknown, tags: Record<string, string>): void {
	try {
		Sentry.captureException(error, { tags });
	} catch {
		// Optional telemetry must never break the caller.
	}
}

/** `attributes` hold only allowlisted tag values (see `SAFE_TAG_VALUES`). */
export function logSentryApiError(
	errorTypes: string[],
	attributes: Record<string, string> = {},
): void {
	try {
		Sentry.logger.error('api_route_error', {
			error_types: errorTypes.join(' | '),
			...attributes,
		});
	} catch {
		// Optional telemetry must never break the caller.
	}
}
