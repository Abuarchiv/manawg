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
	exception?: { values?: Array<{ value?: string; [key: string]: unknown }> };
	breadcrumbs?: unknown[];
};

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

export function sanitizeSentryBreadcrumb<T>(breadcrumb: T): T | null {
	// Generic on purpose so the hook needs no Sentry types; only the fields read below are described.
	const crumb = breadcrumb as unknown as SentryBreadcrumbShape | null;
	if (!crumb || crumb.category === 'console' || crumb.category === 'ui') return null;

	const data: Record<string, string> = {};
	for (const key of ['url', 'from', 'to']) {
		const value = crumb.data?.[key];
		if (typeof value === 'string') data[key] = sanitizeUrl(value);
	}

	return {
		category: crumb.category,
		type: crumb.type,
		level: crumb.level,
		timestamp: crumb.timestamp,
		...(Object.keys(data).length > 0 ? { data } : {}),
	} as unknown as T; // The rebuilt crumb keeps only whitelisted fields, which any Sentry breadcrumb type allows.
}

/** Strips personal data from `event` in place and returns the same object. */
export function sanitizeSentryEvent<T>(event: T): T {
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

	for (const value of safe.exception?.values ?? []) {
		value.value = '[redacted]';
		value.type = safeErrorName(value.type);
	}

	if (safe.tags) {
		safe.tags = Object.fromEntries(
			Object.entries(safe.tags).filter(([key, value]) => SAFE_TAG_VALUES[key]?.has(value) === true),
		);
	}
	if (safe.breadcrumbs) {
		safe.breadcrumbs = safe.breadcrumbs
			.map((breadcrumb) => sanitizeSentryBreadcrumb(breadcrumb))
			.filter((breadcrumb): breadcrumb is unknown => breadcrumb !== null);
	}

	return event;
}
