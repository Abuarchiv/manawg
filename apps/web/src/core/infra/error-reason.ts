/**
 * What an error was about, in fixed words. The message is only matched against patterns here and
 * never travels further; the codes are Postgres' SQLSTATE and Node's system error names.
 */
export interface Diagnosis {
	reason?: string;
	dbCode?: string;
	sysCode?: string;
}

interface Link {
	name: string;
	message: string;
	code: string;
}

/** SQLSTATE: five characters with a digit; no class starts with E, so system codes never match. */
export const DB_CODE = /^(?!E)(?=[A-Z]*\d)[0-9A-Z]{5}$/;
export const SYS_CODE = /^E[A-Z_]{2,30}$/;

function dbReason({ code }: Link): string | undefined {
	if (!DB_CODE.test(code)) return undefined;
	if (code.startsWith('28')) return 'db-auth';
	if (code.startsWith('08') || code.startsWith('57P') || code === '53300') return 'db-connection';
	if (code === '57014' || code === '55P03' || code === '25P03') return 'db-timeout';
	return code.startsWith('23') ? 'db-constraint' : 'db-other';
}

const says =
	(pattern: RegExp) =>
	({ name, message }: Link) =>
		pattern.test(`${name}: ${message}`);

// First match wins, so the specific comes before the general: a failed chunk import also says
// "Failed to fetch", and a lost database connection also says "timeout".
const RULES: Array<[string, (link: Link) => boolean]> = [
	[
		'db-auth',
		says(/password authentication failed|no pg_hba\.conf|Tenant or user not found|SASL/i),
	],
	[
		'db-connection',
		says(
			/Connection terminated|too many clients|remaining connection slots|trying to connect|Client has encountered a connection error/i,
		),
	],
	['db-timeout', says(/statement timeout|lock timeout|Query read timeout/i)],
	['db-constraint', says(/violates [\w-]+( key)? constraint|violates not-null/i)],
	[
		'chunk-load',
		says(
			/ChunkLoadError|Loading (CSS )?chunk|load chunk|dynamically imported module|module script failed/i,
		),
	],
	['sw-register', says(/regist\w* .*service ?worker|service ?worker.* regist/i)],
	['hydration', says(/hydrat|server rendered (HTML|text)/i)],
	[
		'dom-mutation',
		says(
			/(insertBefore|removeChild)'? on 'Node'|not a child of this node|^NotFoundError: The object can ?not be found here/i,
		),
	],
	['storage-quota', says(/QuotaExceededError|quota.*exceeded|exceeded.*quota/i)],
	[
		'storage-blocked',
		says(
			/(localStorage|sessionStorage|indexedDB|Indexed Database).*(denied|not allowed|insecure|lost)|SecurityError: The operation is insecure/i,
		),
	],
	[
		'missing-config',
		says(
			/Missing required environment|is not configured|environment variable.* (missing|not set)/i,
		),
	],
	['push-send', says(/^(WebPushError|NativePushError):/)],
	['mail-send', says(/^Error: Statement mails failed/)],
	['timeout', says(/TimeoutError|timed? ?out|ETIMEDOUT/i)],
	[
		'network',
		says(
			/Failed to fetch|fetch failed|NetworkError|network error|Load failed|socket hang up|ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN/i,
		),
	],
	['aborted', says(/AbortError|\baborted\b/i)],
];

/** The error, its causes and the members of an AggregateError. */
function chain(error: unknown): Link[] {
	const links: Link[] = [];
	const seen = new Set<unknown>();
	const queue = [error];
	for (let index = 0; index < queue.length && links.length < 20; index += 1) {
		const item = queue[index];
		if (typeof item === 'string') links.push({ name: '', message: item, code: '' });
		if (!item || typeof item !== 'object' || seen.has(item)) continue;
		seen.add(item);
		const { name, message, code, cause, errors } = item as Record<string, unknown>;
		links.push({
			name: typeof name === 'string' ? name : '',
			message: typeof message === 'string' ? message.slice(0, 2000) : '',
			code: typeof code === 'string' ? code : '',
		});
		queue.push(cause, ...(Array.isArray(errors) ? errors : []));
	}
	return links;
}

function reasonOf(links: Link[]): string | undefined {
	const react = links
		.map((link) => /Minified React error #(\d{1,3})\b/.exec(link.message)?.[1])
		.find(Boolean);
	const rule = RULES.find(([, matches]) => links.some(matches))?.[0];
	// With an SQLSTATE the database answered, whatever its message sounds like.
	if (links.some(dbReason) && !rule?.startsWith('db-')) {
		return links.map(dbReason).find((reason) => reason && reason !== 'db-other') ?? 'db-other';
	}
	const drizzle = links.some((link) => link.message.startsWith('Failed query:'));
	return (
		links.map(dbReason).find((reason) => reason && reason !== 'db-other') ??
		(react ? `react-${react}` : undefined) ??
		rule ??
		(drizzle ? 'db-other' : undefined)
	);
}

export function diagnose(error: unknown): Diagnosis {
	const links = chain(error);
	const reason = reasonOf(links);
	const dbCode = links.find((link) => DB_CODE.test(link.code))?.code;
	const sysCode = links.find((link) => SYS_CODE.test(link.code))?.code;
	// A database query that failed on the socket is a lost database, not just "network".
	const lostDatabase =
		(reason === 'network' || reason === 'timeout') &&
		links.some((link) => link.message.startsWith('Failed query:'));
	return {
		...(reason ? { reason: lostDatabase ? 'db-connection' : reason } : {}),
		...(dbCode ? { dbCode } : {}),
		...(sysCode ? { sysCode } : {}),
	};
}
