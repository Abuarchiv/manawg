import type { Metadata } from 'next';
import { DEFAULT_LOCALE, isLocale, ogLocale } from '@/shared/i18n/locale';

// Open Graph / Twitter defaults shared by pages that override the layout metadata.
// Next replaces the layout's openGraph/twitter objects wholesale per page, and the
// file-based opengraph-image only applies to its own segment, so we repeat them here.
/** `og:locale` follows the request locale, like the localized title and description. */
export function ogBase(locale: string) {
	return {
		type: 'website',
		locale: ogLocale(isLocale(locale) ? locale : DEFAULT_LOCALE),
		siteName: 'ManaWG',
		images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'ManaWG' }],
	} satisfies NonNullable<Metadata['openGraph']>;
}

export const TWITTER_BASE = {
	card: 'summary_large_image',
	images: ['/opengraph-image'],
} satisfies NonNullable<Metadata['twitter']>;
