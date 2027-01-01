/**
 * Server-side tracing: how long routes, queries and outgoing calls take. Every transaction is
 * rebuilt from the fields below, so nothing the SDK attaches on its own (URLs, query strings,
 * headers, IP, user agent, SQL values) can leave.
 */

type Data = Record<string, unknown>;

interface SpanShape {
	span_id?: string | undefined;
	parent_span_id?: string | undefined;
	trace_id?: string | undefined;
	op?: string | undefined;
	status?: string | undefined;
	origin?: string | undefined;
	description?: string | undefined;
	start_timestamp?: number | undefined;
	timestamp?: number | undefined;
	data?: Data | undefined;
}

interface TransactionShape {
	type?: unknown;
	event_id?: unknown;
	transaction?: string | undefined;
	start_timestamp?: unknown;
	timestamp?: unknown;
	platform?: unknown;
	environment?: unknown;
	release?: unknown;
	sdk?: unknown;
	sdkProcessingMetadata?: unknown;
	contexts?: { trace?: SpanShape | undefined } | undefined;
	spans?: SpanShape[] | undefined;
}

const METHOD = /^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/;
const HEALTH = /\/api\/health\b/;

/** One in five requests; health checks would be most of them and say nothing. */
export function tracesSampler({ name, attributes }: { name: string; attributes?: Data }): number {
	return HEALTH.test(`${name} ${attributes?.['http.target'] ?? ''}`) ? 0 : 0.2;
}

/** The route as Next.js names it (`/wg/[code]/expenses`), never a requested path. */
function routeTemplate(data: Data | undefined): string | undefined {
	const route = data?.['next.route'] ?? data?.['http.route'];
	return typeof route === 'string' ? route.replace(/\/(route|page)$/, '') || '/' : undefined;
}

function method(data: Data | undefined): string | undefined {
	const value = data?.['http.request.method'] ?? data?.['http.method'];
	return typeof value === 'string' && METHOD.test(value) ? value : undefined;
}

/** Literals written into a statement by hand become `?`; bound parameters stay `$1`. */
function parametrised(sql: string): string {
	return sql
		.replace(/'(?:[^']|'')*'/g, '?')
		.replace(/(?<![$\w])\d+(\.\d+)?\b/g, '?')
		.slice(0, 2000);
}

function origin(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	try {
		const url = new URL(value);
		return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : undefined;
	} catch {
		return undefined;
	}
}

function safeData(data: Data | undefined): Data {
	const status = data?.['http.response.status_code'] ?? data?.['http.status_code'];
	const step = data?.['next.span_type'];
	const system = data?.['db.system.name'] ?? data?.['db.system'];
	const route = routeTemplate(data);
	const verb = method(data);
	return {
		...(verb ? { 'http.request.method': verb } : {}),
		...(typeof status === 'number' ? { 'http.response.status_code': status } : {}),
		...(route ? { 'http.route': route } : {}),
		...(typeof step === 'string' && /^[A-Za-z]+\.[A-Za-z]+$/.test(step)
			? { 'next.span_type': step }
			: {}),
		...(typeof system === 'string' && /^[a-z]+$/.test(system) ? { 'db.system.name': system } : {}),
	};
}

/** A span named only from what is safe to name it with. */
function description(span: SpanShape): string | undefined {
	const data = safeData(span.data);
	if (span.op?.startsWith('db')) {
		return span.description === undefined ? undefined : parametrised(span.description);
	}
	if (span.op === 'http.client') {
		const target = origin(span.data?.['url.full'] ?? span.data?.['http.url'] ?? span.data?.url);
		return [data['http.request.method'], target].filter(Boolean).join(' ') || span.op;
	}
	return (
		[data['next.span_type'] ?? span.op, data['http.route']].filter(Boolean).join(' ') || undefined
	);
}

function safeSpan(span: SpanShape): SpanShape {
	return {
		span_id: span.span_id,
		parent_span_id: span.parent_span_id,
		trace_id: span.trace_id,
		op: span.op,
		status: span.status,
		origin: span.origin,
		start_timestamp: span.start_timestamp,
		timestamp: span.timestamp,
		data: safeData(span.data),
	};
}

export function sanitizeTransaction<T>(event: T): T | null {
	const source = event as unknown as TransactionShape;
	const root = source.contexts?.trace;
	const route = routeTemplate(root?.data);
	// Without a route template there is nothing safe to file it under (proxy, static responses).
	if (!route || HEALTH.test(route)) return null;
	const name = [method(root?.data), route].filter(Boolean).join(' ');
	const clean: TransactionShape & { transaction_info: { source: string } } = {
		type: source.type,
		event_id: source.event_id,
		transaction: name,
		transaction_info: { source: 'route' },
		start_timestamp: source.start_timestamp,
		timestamp: source.timestamp,
		platform: source.platform,
		environment: source.environment,
		release: source.release,
		sdk: source.sdk,
		// Holds the sampling context of the envelope header; its name is replaced there too.
		sdkProcessingMetadata: {},
		contexts: { trace: safeSpan(root ?? {}) },
		spans: (source.spans ?? []).map((span) => ({
			...safeSpan(span),
			description: description(span),
		})),
	};
	return clean as unknown as T;
}

export const tracingOptions = {
	// Streamed spans (the v11 default) bypass `beforeSendTransaction`; whole transactions do not.
	traceLifecycle: 'static',
	tracesSampler,
	beforeSendTransaction: sanitizeTransaction,
	// No trace headers on requests to the database, push or mail providers.
	tracePropagationTargets: [],
} as const;
