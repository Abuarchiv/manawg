import { headers } from 'next/headers';
import { loadDashboardData } from '@/composition/dashboard-data';
import { loadWgViewer } from '@/core/guards/load-wg-viewer';
import { CachedFetchSeed } from '@/core/hooks/cached-fetch-seed';
import { isValidShareCode, normalizeShareCode } from '@/core/utils/share-code';
import { loadFixtureWgView } from '@/fixtures/pages';
import { WgHome } from './_components/WgHome';

/**
 * The dashboard for the first paint of a page load. Moving between tabs renders from the client's
 * cache, so those requests (no `document` destination) skip the queries, and so does a browser
 * that does not send the header. Without data the page reads the dashboard itself.
 */
async function loadFirstDashboard(code: string) {
	if ((await headers()).get('sec-fetch-dest') !== 'document') return null;
	if (!isValidShareCode(code) || loadFixtureWgView(code)) return null;
	const access = (await loadWgViewer(code))?.access;
	if (!access) return null;
	// The page's own read reports the failure and offers to try again.
	const data = await loadDashboardData(access.id, access.memberId, code).catch(() => null);
	return data && { memberId: access.memberId, data };
}

export default async function WgHomePage({ params }: { params: Promise<{ code: string }> }) {
	const code = normalizeShareCode((await params).code);
	const first = await loadFirstDashboard(code);
	if (!first) return <WgHome />;
	return (
		<CachedFetchSeed url={`/api/wg/${encodeURIComponent(code)}/dashboard`} {...first}>
			<WgHome />
		</CachedFetchSeed>
	);
}
