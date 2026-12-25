import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getTranslations } from 'next-intl/server';
import { safeNextPath } from '@/core/auth/next-path';
import { PASSWORD_RECOVERY_COOKIE } from '@/core/auth/password-pending';
import { getAuthenticatedUserFromCookies } from '@/core/auth/server';
import { ResetClient } from './ResetClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta.authReset');
	return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function PasswordResetPage({
	searchParams,
}: {
	searchParams: Promise<{ choose?: string; next?: string }>;
}) {
	const [cookieStore, user, { choose, next }] = await Promise.all([
		cookies(),
		// An unreachable auth server shows the "request a new link" form instead of failing the page.
		getAuthenticatedUserFromCookies().catch(() => null),
		searchParams,
	]);
	const recoveryRequested = Boolean(
		user && cookieStore.get(PASSWORD_RECOVERY_COOKIE)?.value === user.id,
	);

	const chosen = choose === '1' ? safeNextPath(next ?? null) : '/';
	return (
		<ResetClient
			// A link opened while the page shows the request starts over with its own form.
			key={String(recoveryRequested)}
			recovery={recoveryRequested ? (choose === '1' ? 'choose' : 'reset') : null}
			continueTo={chosen === '/' ? '/login' : chosen}
		/>
	);
}
