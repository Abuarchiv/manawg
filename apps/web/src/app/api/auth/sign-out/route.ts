import { z } from 'zod';
import { SESSION_HINT_COOKIE, sessionHintCookieOptions } from '@/core/auth/cookie-options';
import { authPost } from '@/core/auth/route-helpers';
import { readVerifiedUser } from '@/core/auth/verified-user';
import { removeAccountDevices } from '@/core/db/account-devices';
import { logApiError } from '@/core/infra/observability';

const schema = z.object({
	everywhere: z.boolean().optional(),
	/** Where this device receives push: the native app sends its device token. */
	pushEndpoint: z.string().min(1).max(2048).optional(),
});

/**
 * Ends this browser's session (every device with `everywhere`), stops its push and removes every
 * Supabase cookie. `pushRemoved: false` in the answer: the session is over, but this device or, with
 * `everywhere`, the others may still be registered for push.
 */
export const POST = authPost(schema, async ({ supabase, cookies, request, data }) => {
	const { everywhere, pushEndpoint } = data;
	// Read before the session ends: afterwards nobody could prove whose devices they are.
	const user = everywhere || pushEndpoint ? await readVerifiedUser(supabase.auth) : null;
	const { error } = await supabase.auth.signOut({ scope: everywhere ? 'global' : 'local' });
	if (error) throw error;
	for (const { name } of request.cookies.getAll()) {
		if (name.startsWith('sb-')) cookies.set(name, '', { path: '/', maxAge: 0 });
	}
	cookies.set(SESSION_HINT_COOKIE, '', {
		...sessionHintCookieOptions(request.nextUrl.protocol === 'https:'),
		maxAge: 0,
	});
	if (!everywhere && !pushEndpoint) return { ok: true };
	// The session was over before, so nobody could prove whose devices they are.
	if (!user) return { ok: true, pushRemoved: false };
	// Only once the session is over: a failed sign-out keeps push, a broken database never keeps a
	// lost phone signed in, and no device can register again after its row is gone.
	try {
		await removeAccountDevices(user.id, everywhere ? undefined : pushEndpoint);
	} catch (err) {
		logApiError('[auth/sign-out] push devices could not be removed', err);
		return { ok: true, pushRemoved: false };
	}
	return { ok: true };
});
