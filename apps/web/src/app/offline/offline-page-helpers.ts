import { hasSessionCookie } from '@/core/auth/session-hint';
import { parseAccountWgs } from '@/core/infra/account-wgs';
import { anySignal, REQUEST_TIMEOUT_MS } from '@/core/infra/api-client';

export type AccountMembership = { code: string; memberId: string };

export async function getAccountMemberships(
	signal?: AbortSignal,
): Promise<AccountMembership[] | null> {
	// Signed-out visitors: no probe, no 401 in the console (same as /login).
	if (!hasSessionCookie()) return null;
	// A hung connection ends in the unreachable state instead of an endless check.
	const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
	const res = await fetch('/api/wg/mine', {
		cache: 'no-store',
		signal: signal ? anySignal([signal, timeout]) : timeout,
	});
	if (res.status === 401) return null;
	if (!res.ok) throw new Error('account_wgs_failed');
	const wgs = parseAccountWgs(await res.json());
	if (!wgs) throw new Error('account_wgs_invalid');
	return wgs.flatMap(({ code, memberId }) => (memberId ? [{ code, memberId }] : []));
}
