import type { NextRequest, NextResponse } from 'next/server';
import { isSessionAlive } from '@/core/auth/server';
import { serviceUnavailable, unauthorized } from '@/core/http/api-errors';
import { logApiError } from '@/core/infra/observability';

/**
 * For writes that outlast the session, such as registering a device for push: null when the session
 * still exists, else the 401 (or a 503 while Auth is down). Costs a round trip to Auth.
 */
export async function requireLiveSession(
	req: NextRequest,
	label: string,
): Promise<NextResponse | null> {
	try {
		if (await isSessionAlive(req)) return null;
	} catch (err) {
		logApiError(`[${label}] auth error`, err);
		return serviceUnavailable('db_error');
	}
	return unauthorized('auth_required', 'auth_required');
}
