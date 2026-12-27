import { NextResponse } from 'next/server';
import { noStore, notFound } from '@/core/http/api-errors';

// Read at runtime, so the published image needs no rebuild.
export const dynamic = 'force-dynamic';

const ANDROID_PACKAGE = 'com.manawg.app';

/** Proves to Android that the app signed with these certificates may open links of this instance. */
export function GET(): NextResponse {
	const fingerprints = (process.env.ANDROID_CERT_SHA256 ?? '')
		.split(',')
		.map((fingerprint) => fingerprint.trim().toUpperCase())
		.filter(Boolean);
	if (fingerprints.length === 0) return noStore(notFound());
	return NextResponse.json([
		{
			relation: ['delegate_permission/common.handle_all_urls'],
			target: {
				namespace: 'android_app',
				package_name: ANDROID_PACKAGE,
				sha256_cert_fingerprints: fingerprints,
			},
		},
	]);
}
