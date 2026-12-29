import { EXPECTED_MEMBER_ID_HEADER, PUSH_ENDPOINT_HEADER } from '@/shared/lib/member-header';
import {
	ApiError,
	codeFromStatus,
	INVALID_RESPONSE_CODE,
	isMembershipLost,
	NETWORK_ERROR_CODE,
	readErrorCode,
	TEXT_BLOCKED_CODE,
} from '~/lib/api-errors';
import { API_URL } from '~/lib/config';
import { locale } from '~/lib/i18n';
import { trackFailure, trackWrite } from '~/lib/telemetry';
import { hasBlockedText } from '~/lib/text-filter';

export { ApiError };

const REQUEST_TIMEOUT_MS = 15_000;
/** For a request the server answers only after its own call to a mail provider, which takes up to 15 s. */
export const MAIL_TIMEOUT_MS = 40_000;

export function errorCode(error: unknown): string {
	return error instanceof ApiError ? error.code : 'unexpected_error';
}

type RequestOptions = {
	method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
	body?: unknown;
	/** The member this screen acts as; the server refuses the call if the session is another one. */
	memberId?: string;
	idempotencyKey?: string;
	timeoutMs?: number;
	/** The push token of this phone, when asking whether the server knows it. */
	pushEndpoint?: string | null;
};

type AccessHandlers = {
	/** A WG request found the session gone (signed out elsewhere, account deleted). */
	sessionEnded: () => void;
	/** The member a screen acts as is no longer part of its flat. */
	membershipLost: (memberId: string) => void;
};

let access: AccessHandlers | null = null;

export function setAccessHandlers(handlers: AccessHandlers): void {
	access = handlers;
}

/**
 * Calls the ManaWG API. The session lives in the HttpOnly cookies the server sets at sign-in: the
 * platform's cookie store keeps and sends them, so no token ever reaches JavaScript. The server
 * accepts writes only with its own `Origin`, which a native client has to name itself.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
	const {
		method = 'GET',
		body,
		memberId,
		idempotencyKey,
		timeoutMs = REQUEST_TIMEOUT_MS,
		pushEndpoint,
	} = options;
	// Nothing insulting gets into a flat from here; a report may quote what it is about.
	const writesText = (method === 'POST' || method === 'PATCH') && path.startsWith('/api/wg');
	if (writesText && !path.endsWith('/reports') && hasBlockedText(body)) {
		throw new ApiError(400, TEXT_BLOCKED_CODE);
	}
	const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': locale };
	if (method !== 'GET') headers.Origin = API_URL;
	if (body !== undefined) headers['Content-Type'] = 'application/json';
	if (memberId) headers[EXPECTED_MEMBER_ID_HEADER] = memberId;
	if (pushEndpoint) headers[PUSH_ENDPOINT_HEADER] = pushEndpoint;
	if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), timeoutMs);
	try {
		let response: Response;
		let text: string;
		try {
			response = await fetch(`${API_URL}${path}`, {
				method,
				headers,
				credentials: 'include',
				signal: controller.signal,
				...(body === undefined ? {} : { body: JSON.stringify(body) }),
			});
			text = await response.text();
		} catch {
			trackFailure(path, NETWORK_ERROR_CODE);
			throw new ApiError(0, NETWORK_ERROR_CODE);
		}
		let data: unknown;
		try {
			data = text ? JSON.parse(text) : undefined;
		} catch {
			if (response.ok) {
				trackFailure(path, NETWORK_ERROR_CODE);
				throw new ApiError(0, INVALID_RESPONSE_CODE);
			}
		}
		if (response.ok) {
			if (method !== 'GET') trackWrite(method, path, body, data);
			return data as T;
		}
		const code = readErrorCode(data) || codeFromStatus(response.status);
		trackFailure(path, code);
		if (code === 'auth_required' && path.startsWith('/api/wg')) access?.sessionEnded();
		if (memberId && isMembershipLost(code)) access?.membershipLost(memberId);
		throw new ApiError(response.status, code, data);
	} finally {
		clearTimeout(timeout);
	}
}
