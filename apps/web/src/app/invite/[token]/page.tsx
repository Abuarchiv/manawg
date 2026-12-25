import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { InviteClient } from './InviteClient';
import { guestPreview, inviteMetadata } from './invite-metadata';

// Dynamic, so the metadata of one token is never cached for another.
export const dynamic = 'force-dynamic';

export async function generateMetadata({
	params,
}: {
	params: Promise<{ token: string }>;
}): Promise<Metadata> {
	const [{ token }, locale] = await Promise.all([params, getLocale()]);
	return inviteMetadata(token, locale);
}

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
	const { token } = await params;
	const cookieNames = (await cookies()).getAll().map((cookie) => cookie.name);
	return <InviteClient token={token} guest={await guestPreview(token, cookieNames)} />;
}
