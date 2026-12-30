import {
	BROWSERS,
	clientContext,
	DEVICES,
	isAutomated,
	SYSTEMS,
} from '@/shared/lib/client-context';
import { DB_CODE, diagnose, SYS_CODE } from './error-reason';

type SentryBreadcrumbShape = {
	category?: string;
	type?: string;
	level?: string;
	timestamp?: number;
	data?: Record<string, unknown>;
	message?: string;
};

type SentryEventShape = {
	user?: unknown;
	request?: { url?: string; method?: string; [key: string]: unknown };
	message?: string | undefined;
	logentry?: unknown;
	extra?: unknown;
	contexts?: Record<string, unknown> | undefined;
	tags?: Record<string, string>;
	transaction?: string;
	culprit?: string;
	exception?: {
		values?: Array<{
			type?: string;
			value?: string;
			stacktrace?: { frames?: unknown[] };
			[key: string]: unknown;
		}>;
	};
	breadcrumbs?: unknown[];
	fingerprint?: string[];
};

type SentryHintShape = { originalException?: unknown };

export const SAFE_TAG_VALUES: Record<string, ReadonlySet<string>> = {
	// One value per `captureException(…, { action })` call site; unlisted values are dropped.
	action: new Set([
		'cachedFetch',
		'dispatchNotificationSafely',
		'importOcr',
		'receiptOcr',
		'loadDashboardData',
		'offlineAutoSync',
		'refreshMembers',
		'swRegister',
		'syncOfflineActions',
	]),
	area: new Set(['startup', 'rate-limit']),
	cause: new Set(['upstash-not-configured', 'limiter-call-failed']),
	// One value per error.tsx; keep in sync when a route boundary is added.
	boundary: new Set([
		'global',
		'root',
		'wg-code',
		'wg-recurring',
		'wg-activity',
		'wg-expenses',
		'wg-chat',
		'wg-shopping',
		'wg-settings',
		'wg-import',
		'wg-calendar',
		'wg-reminders',
		'wg-statement',
		'wg-pinboard',
		'wg-chores',
		'wg-supplies',
	]),
	cronJob: new Set([
		'event-reminders',
		'chore-reminders',
		'maintenance',
		'recurring-advance',
		'monthly-statements',
	]),
	// NotificationEvent (core/notifications/notifications.ts); a test keeps both lists equal.
	event: new Set([
		'expense.created',
		'expense.updated',
		'expense.deleted',
		'expense.recurring_charged',
		'expense.reminder',
		'expense.debt_settled',
		'expense.payment_voided',
		'import.completed',
		'notification.test',
		'announcement.posted',
		'announcement.commented',
		'announcement.resolved',
		'member.joined',
		'chore.due',
		'chore.reminder',
		'shopping.added',
		'shopping.trip',
		'event.created',
		'event.moved',
		'event.cancelled',
		'event.upcoming',
		'event.today',
		'inventory.low_stock',
		'chat.message',
		'chat.mention',
	]),
	method: new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']),
	// The client, coarse (`clientContext`).
	browser: new Set(BROWSERS),
	os: new Set(SYSTEMS),
	device: new Set(DEVICES),
	surface: new Set(['browser', 'pwa']),
	translated: new Set(['yes', 'no']),
	// What the error was about (`diagnose`); `react-<number>` passes through TAG_PATTERNS.
	reason: new Set([
		'network',
		'timeout',
		'aborted',
		'db-auth',
		'db-connection',
		'db-timeout',
		'db-constraint',
		'db-other',
		'hydration',
		'chunk-load',
		'dom-mutation',
		'storage-quota',
		'storage-blocked',
		'sw-register',
		'missing-config',
		'push-send',
	]),
	// HTTP status a push service answered a send with (`statusCode` of `WebPushError` and `NativePushError`).
	pushStatus: new Set(Array.from({ length: 500 }, (_, index) => String(100 + index))),
	// Machine reason in an Apple web-push error body (`{"reason":"BadJwtToken"}`); other bodies are dropped.
	pushReason: new Set([
		'BadJwtToken',
		'ExpiredProviderToken',
		'InvalidProviderToken',
		'PayloadTooLarge',
		'TooManyRequests',
		'Unregistered',
		'VapidPkHashMismatch',
		// APNs and FCM, for the native apps.
		'BadDeviceToken',
		'DeviceTokenNotForTopic',
		'ExpiredToken',
		'MissingProviderToken',
		'TopicDisallowed',
		'INVALID_ARGUMENT',
		'PERMISSION_DENIED',
		'QUOTA_EXCEEDED',
		'SENDER_ID_MISMATCH',
		'UNAUTHENTICATED',
		'UNAVAILABLE',
		'UNREGISTERED',
		'invalid_grant',
	]),
	// Module whose offline queue failed to replay (`offline.page` of useSyncedCollection).
	page: new Set(['chores', 'expenses', 'pinboard', 'shopping']),
	// Dashboard reads that fall back to an empty value (`withFallback` labels).
	query: new Set([
		'announcements',
		'auditEvents',
		'choreAudits',
		'currentMemberPushOptIn',
		'memberAbsences',
		'myOpenAnnouncements',
	]),
};

/** Tags whose values cannot be listed: they pass by shape. */
const TAG_PATTERNS: Record<string, RegExp> = {
	reason: /^react-\d{1,3}$/,
	dbCode: DB_CODE,
	sysCode: SYS_CODE,
	// A Next.js route template such as `/wg/[code]/expenses`. Without digits and capitals outside the
	// brackets, a real share code, token or id does not pass.
	routePath: /^(?=.{1,160}$)(\/|(\/(\[{1,2}(\.{3})?[A-Za-z]+\]{1,2}|\([a-z-]+\)|@?[a-z_.-]+))+)$/,
};

export function isSafeTag(key: string, value: unknown): boolean {
	if (typeof value !== 'string') return false;
	return SAFE_TAG_VALUES[key]?.has(value) === true || TAG_PATTERNS[key]?.test(value) === true;
}

const TRUSTED_ERROR_NAMES = new Set([
	'Error',
	'EvalError',
	'RangeError',
	'ReferenceError',
	'SyntaxError',
	'TypeError',
	'URIError',
	'AggregateError',
	// DOMException names and the bundler's chunk error: fixed identifiers that tell issues apart.
	'AbortError',
	'ChunkLoadError',
	'DataCloneError',
	'InvalidStateError',
	'NetworkError',
	'NotAllowedError',
	'NotFoundError',
	'NotSupportedError',
	'QuotaExceededError',
	'SecurityError',
	'TimeoutError',
]);

export function safeErrorName(name: unknown): string {
	return typeof name === 'string' && TRUSTED_ERROR_NAMES.has(name) ? name : 'Error';
}

function sanitizeUrl(value: string): string {
	const [withoutQuery = ''] = value.split(/[?#]/, 1);
	const withoutPrivateRoutes = withoutQuery
		.replace(/(\/api\/wg\/invites\/|\/invite\/|\/einladung\/)[^/]+/gi, '$1[redacted]')
		.replace(/(\/wg\/)(?!invites\/)[^/]+/gi, '$1[redacted]')
		.replace(/(\/api\/calendar\/)[^/]+\/[^/]+/gi, '$1[redacted]/[redacted]')
		.replace(
			/(\/(?:storage\/v1\/)?object\/(?:upload\/)?sign\/)[^/?#]+(?:\/[^?#]*)?/gi,
			'$1[redacted]',
		);
	if (!/[?&]X-Amz-Signature=/i.test(value)) return withoutPrivateRoutes;

	const withRedactedS3Key = withoutPrivateRoutes.replace(
		/(\/manawg\/)[^/]+\/([^/]+)\/[^/]+/i,
		'$1[redacted]/$2/[redacted]',
	);
	if (withRedactedS3Key !== withoutPrivateRoutes) return withRedactedS3Key;
	const origin = withoutPrivateRoutes.match(/^https?:\/\/[^/]+/i)?.[0];
	return origin ? `${origin}/[redacted]` : '[redacted]';
}

/** An inline script runs under the address of its page; script files keep the path source maps need. */
function sanitizeFrame(frame: unknown): void {
	if (!frame || typeof frame !== 'object') return;
	const fields = frame as Record<string, unknown>;
	for (const key of ['filename', 'abs_path']) {
		const value = fields[key];
		if (typeof value !== 'string') continue;
		const [file = ''] = value.split(/[?#]/, 1);
		fields[key] = /\.[cm]?[jt]sx?$/.test(file) ? file : sanitizeUrl(value);
	}
}

function clientTags(): Record<string, string> {
	try {
		const { browser, os, device, surface, translated } = clientContext();
		return { browser, os, device, surface, translated };
	} catch {
		// A browser without these APIs still reports the error.
		return {};
	}
}

export function sanitizeSentryBreadcrumb<T>(breadcrumb: T): T | null {
	// Generic on purpose so the hook needs no Sentry types; only the fields read below are described.
	const crumb = breadcrumb as unknown as SentryBreadcrumbShape | null;
	if (!crumb || crumb.category === 'console' || crumb.category === 'ui') return null;

	const data: Record<string, string> = {};
	for (const key of ['url', 'from', 'to']) {
		const value = crumb.data?.[key];
		if (typeof value !== 'string') continue;
		// `http` marks a request the server made; at a push service the path is the device's address.
		data[key] =
			crumb.category === 'http' && URL.canParse(value) ? new URL(value).origin : sanitizeUrl(value);
	}

	return {
		category: crumb.category,
		type: crumb.type,
		level: crumb.level,
		timestamp: crumb.timestamp,
		...(Object.keys(data).length > 0 ? { data } : {}),
	} as unknown as T; // The rebuilt crumb keeps only whitelisted fields, which any Sentry breadcrumb type allows.
}

/**
 * The `beforeSend` of every runtime. Automated browsers report nothing: QA runs and crawlers block
 * service workers and abort requests, which is nobody's bug.
 */
export function beforeSendError<T>(event: T, hint?: SentryHintShape): T | null {
	if (typeof window !== 'undefined' && isAutomated()) return null;
	const thrown = hint?.originalException;
	const message = thrown instanceof Error ? thrown.message : String(thrown ?? '');
	if (message.includes('Service Worker registration blocked')) return null;
	return sanitizeSentryEvent(event, hint);
}

/** Strips personal data from `event` in place and returns the same object. */
export function sanitizeSentryEvent<T>(event: T, hint?: SentryHintShape): T {
	// Same reason as above: only the fields written below are described.
	const safe = event as unknown as SentryEventShape;
	// Sentry fills a missing place with the city of the sender's address, even if it stores no address.
	safe.user = { geo: {} };
	safe.message = undefined;
	safe.logentry = undefined;
	safe.extra = undefined;

	const trace = safe.contexts?.trace;
	const traceFields =
		trace && typeof trace === 'object'
			? Object.fromEntries(
					Object.entries(trace).filter(([key]) =>
						['trace_id', 'span_id', 'parent_span_id', 'op', 'status', 'origin', 'sampled'].includes(
							key,
						),
					),
				)
			: {};
	safe.contexts = Object.keys(traceFields).length > 0 ? { trace: traceFields } : undefined;

	if (safe.request) {
		safe.request = {
			...(safe.request.method ? { method: safe.request.method } : {}),
			...(safe.request.url ? { url: sanitizeUrl(safe.request.url) } : {}),
		};
	}
	if (safe.transaction) safe.transaction = sanitizeUrl(safe.transaction);
	if (safe.culprit) safe.culprit = sanitizeUrl(safe.culprit);

	const values = safe.exception?.values ?? [];
	// Sentry lists the thrown error last, its causes before it.
	const asErrors = values.map((value) => ({ name: value.type, message: value.value }));
	const thrown = diagnose(hint?.originalException);
	const diagnosis = thrown.reason
		? thrown
		: { ...diagnose({ errors: [...asErrors].reverse() }), ...thrown };
	if (safe.tags?.action === 'swRegister') diagnosis.reason = 'sw-register';
	// The reason takes the message's place, so issue titles stay readable.
	values.forEach((value, index) => {
		const reason =
			index === values.length - 1 ? diagnosis.reason : diagnose(asErrors[index]).reason;
		value.value = reason ?? '[redacted]';
		value.type = safeErrorName(value.type);
		value.stacktrace?.frames?.forEach(sanitizeFrame);
	});
	// Without a single frame Sentry would group every such error into one issue.
	if (diagnosis.reason && !values.some((value) => value.stacktrace?.frames?.length)) {
		safe.fingerprint = ['{{ default }}', diagnosis.reason];
	}

	const tags = {
		...safe.tags,
		...diagnosis,
		...(typeof window !== 'undefined' && values.length > 0 ? clientTags() : {}),
	};
	safe.tags = Object.fromEntries(
		Object.entries(tags).filter(([key, value]) => isSafeTag(key, value)),
	) as Record<string, string>;
	if (safe.breadcrumbs) {
		safe.breadcrumbs = safe.breadcrumbs
			.map((breadcrumb) => sanitizeSentryBreadcrumb(breadcrumb))
			.filter((breadcrumb): breadcrumb is unknown => breadcrumb !== null);
	}

	return event;
}
