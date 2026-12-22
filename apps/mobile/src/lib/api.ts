import { EXPECTED_MEMBER_ID_HEADER } from '@/shared/lib/member-header';
import {
	codeFromStatus,
	INVALID_RESPONSE_CODE,
	NETWORK_ERROR_CODE,
	readErrorCode,
} from '~/lib/api-errors';
import { API_URL } from '~/lib/config';
import { locale } from '~/lib/i18n';

const REQUEST_TIMEOUT_MS = 15_000;

/** `status` 0 means no readable answer arrived; a write may still have been stored. */
export class ApiError extends Error {
	readonly status: number;
	readonly code: string;

	constructor(status: number, code: string) {
		super(code);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
	}
}

export function errorCode(error: unknown): string {
	return error instanceof ApiError ? error.code : 'unexpected_error';
}

type RequestOptions = {
	method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
	body?: unknown;
	/** The member this screen acts as; the server refuses the call if the session is another one. */
	memberId?: string;
	idempotencyKey?: string;
};

let onSessionEnded: () => void = () => {};

/** Called when a WG request finds the session gone (signed out elsewhere, account deleted). */
export function setSessionEndedHandler(handler: () => void): void {
	onSessionEnded = handler;
}

/**
 * Calls the ManaWG API. The session lives in the HttpOnly cookies the server sets at sign-in: the
 * platform's cookie store keeps and sends them, so no token ever reaches JavaScript. The server
 * accepts writes only with its own `Origin`, which a native client has to name itself.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
	const { method = 'GET', body, memberId, idempotencyKey } = options;
	const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': locale };
	if (method !== 'GET') headers.Origin = API_URL;
	if (body !== undefined) headers['Content-Type'] = 'application/json';
	if (memberId) headers[EXPECTED_MEMBER_ID_HEADER] = memberId;
	if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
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
			throw new ApiError(0, NETWORK_ERROR_CODE);
		}
		let data: unknown;
		try {
			data = text ? JSON.parse(text) : undefined;
		} catch {
			if (response.ok) throw new ApiError(0, INVALID_RESPONSE_CODE);
		}
		if (response.ok) return data as T;
		const code = readErrorCode(data) || codeFromStatus(response.status);
		if (code === 'auth_required' && path.startsWith('/api/wg')) onSessionEnded();
		throw new ApiError(response.status, code);
	} finally {
		clearTimeout(timeout);
	}
}
