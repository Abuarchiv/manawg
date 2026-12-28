import { NextResponse } from 'next/server';
import { noStore, notFound } from '@/core/http/api-errors';

// Read at runtime, so the published image needs no rebuild.
export const dynamic = 'force-dynamic';

/**
 * Lets the iPhone app of this instance open invitation links. `/auth/*` must stay out: confirmation
 * mails and the Google sign-in have to return to the browser that started them.
 */
export function GET(): NextResponse {
	const appId = process.env.APPLE_APP_ID?.trim();
	if (!appId) return noStore(notFound());
	return NextResponse.json({
		applinks: { details: [{ appIDs: [appId], components: [{ '/': '/invite/*' }] }] },
	});
}
