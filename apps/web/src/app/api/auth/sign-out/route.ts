import { z } from 'zod';
import { SESSION_HINT_COOKIE, sessionHintCookieOptions } from '@/core/auth/cookie-options';
import { authPost } from '@/core/auth/route-helpers';
import { readVerifiedUser } from '@/core/auth/verified-user';
import { removeAccountDevices } from '@/core/db/account-devices';

const schema = z.object({
	everywhere: z.boolean().optional(),
	/** Where this device receives push: the native app sends its device token. */
	pushEndpoint: z.string().min(1).max(2048).optional(),
});

/**
 * Ends this browser's session (every device with `everywhere`), stops its push and removes every
 * Supabase cookie.
 */
export const POST = authPost(schema, async ({ supabase, cookies, request, data }) => {
	const { everywhere, pushEndpoint } = data;
	// Before the session ends: afterwards nobody could prove whose device it is, and a phone that
	// was handed on would keep showing the flat's notifications.
	if (everywhere || pushEndpoint) {
		const user = await readVerifiedUser(supabase.auth);
		if (user) await removeAccountDevices(user.id, everywhere ? undefined : pushEndpoint);
	}
	const { error } = await supabase.auth.signOut({ scope: everywhere ? 'global' : 'local' });
	if (error) throw error;
	for (const { name } of request.cookies.getAll()) {
		if (name.startsWith('sb-')) cookies.set(name, '', { path: '/', maxAge: 0 });
	}
	cookies.set(SESSION_HINT_COOKIE, '', {
		...sessionHintCookieOptions(request.nextUrl.protocol === 'https:'),
		maxAge: 0,
	});
	return { ok: true };
});
