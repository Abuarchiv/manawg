import { cookies } from 'next/headers';
import { SESSION_HINT_COOKIE } from '@/core/auth/cookie-options';
import { hasSupabaseEnv } from '@/core/auth/supabase-env';
import { getAppUrl } from '@/shared/lib/app-url';
import { LoginClient } from './LoginClient';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
	const hint = (await cookies()).get(SESSION_HINT_COOKIE)?.value === '1';
	// Without Supabase there is no such cookie, and the client asks the server in any case.
	return <LoginClient appOrigin={getAppUrl()} sessionHint={hint || !hasSupabaseEnv()} />;
}
