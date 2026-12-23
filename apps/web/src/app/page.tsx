import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { PublicApp } from '@/components/entry/PublicApp';
import { ogBase, TWITTER_BASE } from '@/shared/lib/og';

// Entry page stays noindex (inherited from the layout) and carries no canonical:
// a cross-domain canonical on a noindex page is a contradictory signal to Google.
// The brand ranks through manawg.com, which this page links to in its footer.
export async function generateMetadata(): Promise<Metadata> {
	const [t, locale] = await Promise.all([getTranslations('meta.brand'), getLocale()]);
	const title = t('title');
	const description = t('description');
	return {
		title,
		description,
		openGraph: { ...ogBase(locale), title, description, url: '/' },
		twitter: { ...TWITTER_BASE, title, description },
	};
}

/**
 * App entry point. On its own origin the app needs a real `/`: it is the
 * manifest's start_url, so it is where every PWA launch and every push
 * notification without a deeper target lands.
 */
export default function Entry() {
	return <PublicApp />;
}
