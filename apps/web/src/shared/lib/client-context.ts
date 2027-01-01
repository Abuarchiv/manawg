/**
 * The coarse description of the client that analytics and error reports share. Every value comes
 * from a fixed list; the user agent itself is only read here to pick from it.
 */
import { isLocale, type Locale } from '@/shared/i18n/locale';

export const BROWSERS = [
	'Chrome',
	'Safari',
	'Firefox',
	'Edge',
	'Samsung Internet',
	'Opera',
	'Other',
] as const;
export const SYSTEMS = [
	'iOS',
	'Android',
	'Windows',
	'Mac OS X',
	'Linux',
	'Chrome OS',
	'Other',
] as const;
export const DEVICES = ['Mobile', 'Tablet', 'Desktop'] as const;

interface UserAgentInfo {
	browser: (typeof BROWSERS)[number];
	os: (typeof SYSTEMS)[number];
	device: (typeof DEVICES)[number];
}

// Order matters: Edge, Opera and Samsung Internet also name Chrome, and Chrome also names Safari.
const BROWSER_MARKS: Array<[UserAgentInfo['browser'], RegExp]> = [
	['Edge', /Edg(e|A|iOS)?\//],
	['Opera', /OPR\/|OPT\/|OPiOS|Opera/],
	['Samsung Internet', /SamsungBrowser\//],
	['Firefox', /Firefox\/|FxiOS\//],
	['Chrome', /Chrome\/|CriOS\/|Chromium\//],
	['Safari', /Safari\//],
];

export function parseUserAgent(userAgent: string, maxTouchPoints = 0): UserAgentInfo {
	// iPadOS asks for desktop sites and then reports as a Mac; only the touch screen tells.
	const iPadAsMac = /Macintosh/.test(userAgent) && maxTouchPoints > 1;
	const os = /iPhone|iPad|iPod/.test(userAgent)
		? 'iOS'
		: iPadAsMac
			? 'iOS'
			: /Android/.test(userAgent)
				? 'Android'
				: /CrOS/.test(userAgent)
					? 'Chrome OS'
					: /Windows/.test(userAgent)
						? 'Windows'
						: /Mac OS X|Macintosh/.test(userAgent)
							? 'Mac OS X'
							: /Linux/.test(userAgent)
								? 'Linux'
								: 'Other';
	const device =
		iPadAsMac || /iPad|Tablet/.test(userAgent) || (os === 'Android' && !/Mobi/.test(userAgent))
			? 'Tablet'
			: /Mobi|iPhone|iPod/.test(userAgent)
				? 'Mobile'
				: 'Desktop';
	const browser = BROWSER_MARKS.find(([, mark]) => mark.test(userAgent))?.[0] ?? 'Other';
	return { browser, os, device };
}

/** QA runs, Lighthouse and crawlers are not people: they send no analytics and no errors. */
export function isAutomated(): boolean {
	return (
		navigator.webdriver === true ||
		// Cubot is a phone maker. Written without a lookbehind, which Safari before 16.4 rejects.
		/(^|[^u]|[^c]u)bot\b|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|bingpreview|google-inspectiontool|obscura/i.test(
			navigator.userAgent ?? '',
		)
	);
}

interface ClientContext extends UserAgentInfo {
	surface: 'browser' | 'pwa';
	locale?: Locale;
	/** The page was machine translated (Chrome marks `<html>`, Edge its text nodes). */
	translated: 'yes' | 'no';
}

export function clientContext(): ClientContext {
	const installed =
		window.matchMedia?.('(display-mode: standalone)').matches === true ||
		(navigator as { standalone?: boolean }).standalone === true;
	const client = parseUserAgent(navigator.userAgent ?? '', navigator.maxTouchPoints);
	const root = typeof document === 'undefined' ? undefined : document.documentElement;
	const language = root?.lang?.split('-')[0];
	const translated =
		/\btranslated-(ltr|rtl)\b/.test(root?.className ?? '') ||
		Boolean(document?.querySelector?.('[_msttexthash]'));
	return {
		...client,
		// On the home screen of an iPhone or iPad the user agent leaves out "Safari".
		...(installed && client.os === 'iOS' && client.browser === 'Other'
			? { browser: 'Safari' }
			: {}),
		surface: installed ? 'pwa' : 'browser',
		...(isLocale(language) ? { locale: language } : {}),
		translated: translated ? 'yes' : 'no',
	};
}
