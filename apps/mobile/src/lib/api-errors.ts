import type { Message } from '@/shared/i18n/message';

export { INVALID_RESPONSE_CODE, NETWORK_ERROR_CODE } from '@/core/http/error-codes';

/** The app itself refused to send a text with an insult in it; see `writeError`. */
export const TEXT_BLOCKED_CODE = 'text_blocked';

/**
 * What to say about a failed write of a text: `message` comes from the web app, which does not know
 * the refusal of this one.
 */
export function writeError(code: string, message: Message): Message | 'native.textBlocked' {
	return code === TEXT_BLOCKED_CODE ? 'native.textBlocked' : message;
}

/** `status` 0 means no readable answer arrived; a write may still have been stored. */
export class ApiError extends Error {
	readonly status: number;
	readonly code: string;
	/** The JSON of the answer, for the few errors that carry more than their code. */
	readonly body: unknown;

	constructor(status: number, code: string, body?: unknown) {
		super(code);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
		this.body = body;
	}
}

/** The flat an invitation leads to when the account is in it already; null for any other error. */
export function shareCodeOf(error: unknown): string | null {
	if (!(error instanceof ApiError) || error.code !== 'already_member') return null;
	const { shareCode } = (error.body ?? {}) as { shareCode?: unknown };
	return typeof shareCode === 'string' && shareCode ? shareCode : null;
}

const MEMBERSHIP_LOST = new Set(['not_a_member', 'member_deactivated', 'wg_not_found']);

/** The flat refuses this member for good: moved out, removed, or the flat is gone. */
export function isMembershipLost(code: string): boolean {
	return MEMBERSHIP_LOST.has(code);
}

/** The error code of a failed answer (`error` first, then `code`), or '' when the body has none. */
export function readErrorCode(body: unknown): string {
	if (typeof body !== 'object' || body === null) return '';
	const { error, code } = body as { error?: unknown; code?: unknown };
	if (typeof error === 'string' && error) return error;
	return typeof code === 'string' ? code : '';
}

/** The code for a failed answer without a JSON error body, such as a page from a proxy. */
export function codeFromStatus(status: number): string {
	if (status === 429) return 'too_many_requests';
	return status >= 500 ? 'server_error' : `http_${status}`;
}
