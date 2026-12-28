import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { rateLimitResponse } from '@/core/http/api-errors';
import { checkEnv, runtimeEnv } from '@/core/infra/env';
import { logApiError } from '@/core/infra/observability';
import { checkRateLimit, clientIpKey, healthLimiter } from '@/core/rate-limit';
import { LATEST_ANDROID_VERSION, MIN_APP_VERSION } from '@/shared/lib/min-app-version';

/**
 * Readiness probe.
 *
 * Deliberately says nothing an attacker could use: no variable values, no
 * connection strings, no error text from the database. It answers one question
 * (can this instance serve traffic correctly) plus the names of features that
 * are switched off, so a deploy that silently lost its Redis or VAPID config is
 * visible without reading logs.
 *
 * It carries its own rate limit because `/api/health` is not in the proxy
 * matcher; without one, an unauthenticated caller could drive a database query
 * per request.
 *
 * A healthy answer may sit in a shared cache for four minutes, so an uptime monitor polling every
 * minute runs the function a few times an hour instead of every time; an outage still shows within
 * five minutes. Anything else is never cached. Callers that need a live answer (deploy polling)
 * add a unique query parameter, which the CDN keys on.
 */

export const dynamic = 'force-dynamic';

const DB_PROBE_TIMEOUT_MS = 2_000;
const HEALTHY_CACHE_CONTROL = 'public, s-maxage=240';

type ProbeStatus = 'ok' | 'unreachable';

async function probeDatabase(): Promise<ProbeStatus> {
	try {
		const { db } = await import('@/core/db');
		const { sql } = await import('drizzle-orm');
		await Promise.race([
			db.execute(sql`select 1`),
			new Promise((_resolve, reject) =>
				setTimeout(() => reject(new Error('db probe timed out')), DB_PROBE_TIMEOUT_MS),
			),
		]);
		return 'ok';
	} catch (err) {
		// The reason belongs in the logs, not in an unauthenticated response.
		logApiError('[health] database probe failed', err);
		return 'unreachable';
	}
}

export async function GET(req: NextRequest): Promise<NextResponse> {
	const limit = await checkRateLimit(healthLimiter, `health:${clientIpKey(req)}`);
	const limited = rateLimitResponse(limit, 'rate_limited');
	if (limited) {
		limited.headers.set('Cache-Control', 'no-store');
		return limited;
	}

	const env = checkEnv(runtimeEnv());
	const database = await probeDatabase();
	const healthy = env.ok && database === 'ok';

	return NextResponse.json(
		{
			status: healthy ? 'ok' : 'degraded',
			database,
			// Count only: variable names would enable config enumeration.
			missingRequiredCount: env.missingRequired.length,
			degradedFeatures: env.degraded.map((entry) => entry.feature),
			// The repository is public; the release workflow waits for this commit to serve.
			version: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
			release: process.env.NEXT_PUBLIC_APP_VERSION ?? null,
			minAppVersion: MIN_APP_VERSION,
			latestAndroidVersion: LATEST_ANDROID_VERSION,
		},
		{
			status: healthy ? 200 : 503,
			headers: { 'Cache-Control': healthy ? HEALTHY_CACHE_CONTROL : 'no-store' },
		},
	);
}
