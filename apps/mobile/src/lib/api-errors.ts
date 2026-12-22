export { INVALID_RESPONSE_CODE, NETWORK_ERROR_CODE } from '@/core/http/error-codes';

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
