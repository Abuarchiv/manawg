import { readFileSync } from 'node:fs';
import path from 'node:path';
import bundleAnalyzer from '@next/bundle-analyzer';
import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { copyTesseractAssets } from './scripts/copy-tesseract-assets.mjs';

copyTesseractAssets();

const withBundleAnalyzer = bundleAnalyzer({
	enabled: process.env.ANALYZE === 'true',
	openAnalyzer: false,
});

const securityHeaders = [
	{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
	{ key: 'X-Content-Type-Options', value: 'nosniff' },
	{ key: 'X-Frame-Options', value: 'DENY' },
	{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
	{
		key: 'Permissions-Policy',
		value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
	},
	{ key: 'X-DNS-Prefetch-Control', value: 'off' },
];

// The release version lives in the root package.json; CHANGELOG.md and the release tag follow it.
const { version: APP_VERSION } = JSON.parse(
	readFileSync(path.join(process.cwd(), '..', '..', 'package.json'), 'utf8'),
) as { version: string };

// The Docker image packs its scripts and styles with Brotli on start (scripts/selfhost/public-env.mjs)
// and answers every browser that takes Brotli with those files; Next itself only knows gzip.
const standalone = process.env.NEXT_OUTPUT_STANDALONE === 'true';
const packed = (extension: string) => ({
	source: `/_next/static/:file(.*\\.${extension})`,
	has: [
		{ type: 'header' as const, key: 'accept-encoding', value: '(?:.*[\\s,])?br(?:[\\s,;].*)?' },
	],
});
const PACKED_TYPES = { js: 'application/javascript', css: 'text/css' };

const nextConfig: NextConfig = {
	env: {
		NEXT_PUBLIC_APP_VERSION: APP_VERSION,
		NEXT_PUBLIC_SENTRY_ENVIRONMENT: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'development',
		NEXT_PUBLIC_SENTRY_RELEASE:
			process.env.SENTRY_RELEASE ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'local',
	},
	distDir: process.env.NEXT_DIST_DIR ?? '.next',
	// Keep next dev from generating extra files in the app directory.
	agentRules: false,
	// Responses do not advertise the framework.
	poweredByHeader: false,
	// The Docker image (Dockerfile) runs the self-contained server; Vercel builds without it.
	...(standalone
		? { output: 'standalone' as const, outputFileTracingRoot: path.join(process.cwd(), '..', '..') }
		: {}),
	typescript: {
		tsconfigPath: process.env.NEXT_TSCONFIG_PATH ?? 'tsconfig.json',
	},
	// Browsers and bookmark importers still ask for /favicon.ico; the metadata icons are PNG/SVG.
	async rewrites() {
		return {
			beforeFiles: standalone
				? Object.keys(PACKED_TYPES).map((extension) => ({
						...packed(extension),
						destination: '/_next/static/:file.br',
					}))
				: [],
			afterFiles: [{ source: '/favicon.ico', destination: '/favicon-32.png' }],
			fallback: [],
		};
	},
	// German route names redirect to their English equivalents so old mails, bookmarks and installed PWAs keep working.
	async redirects() {
		const top = {
			neu: 'login',
			registrieren: 'signup',
			einladung: 'invite',
			entdecken: 'discover',
		};
		const wg = {
			abos: 'recurring',
			abrechnung: 'statement',
			aktivitaet: 'activity',
			ausgaben: 'expenses',
			einkauf: 'shopping',
			einstellungen: 'settings',
			kalender: 'calendar',
			mahnungen: 'reminders',
			pinnwand: 'pinboard',
			putzen: 'chores',
			vorraete: 'supplies',
		};
		// Public previews use the same slugs, except Fixkosten, which was `fixkosten` there.
		const modules = { ...wg, fixkosten: 'recurring' };
		return [
			...Object.entries(modules).map(([from, to]) => ({
				source: `/:prefix(entdecken|discover)/${from}`,
				destination: `/discover/${to}`,
				permanent: true,
			})),
			// Separate rules for the bare path: an empty :path* leaves a trailing slash on Vercel.
			...Object.entries(top).flatMap(([from, to]) => [
				{ source: `/${from}`, destination: `/${to}`, permanent: true },
				{ source: `/${from}/:path+`, destination: `/${to}/:path+`, permanent: true },
			]),
			// Monthly statement mails sent before the rename link `?monat=`.
			{
				source: '/wg/:code/statement',
				has: [{ type: 'query', key: 'monat', value: '(?<month>\\d{4}-\\d{2})' }],
				destination: '/wg/:code/statement?month=:month',
				permanent: true,
			},
			...Object.entries(wg).flatMap(([from, to]) => [
				{ source: `/wg/:code/${from}`, destination: `/wg/:code/${to}`, permanent: true },
				{
					source: `/wg/:code/${from}/:path+`,
					destination: `/wg/:code/${to}/:path+`,
					permanent: true,
				},
			]),
		];
	},
	async headers() {
		return [
			{ source: '/:path*', headers: securityHeaders },
			...(standalone
				? Object.entries(PACKED_TYPES).map(([extension, type]) => ({
						...packed(extension),
						headers: [
							{ key: 'Content-Encoding', value: 'br' },
							{ key: 'Content-Type', value: `${type}; charset=UTF-8` },
							{ key: 'Vary', value: 'Accept-Encoding' },
						],
					}))
				: []),
			// Vercel otherwise labels header-less API responses "public, max-age=0, must-revalidate".
			// This rule overrides a route's own Cache-Control, so /api/health (which a CDN may cache
			// while healthy) is left out and sets its own.
			{
				source: '/api/:path((?!health$).*)',
				headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
			},
			// The manifest language follows the locale cookie and Accept-Language; shared caches must not mix them.
			{
				source: '/manifest.webmanifest',
				headers: [{ key: 'Vary', value: 'Accept-Language, Cookie' }],
			},
		];
	},
	experimental: {
		// Has its own switch next to agentRules, else next dev still writes an AGENTS.md.
		agentUpgrade: false,
		// TypeScript 7 ships no compiler API, so the build type-checks with its CLI.
		useTypeScriptCli: true,
		// Visited and prefetched tabs stay in the router cache for 5 minutes: a tab tap without a
		// network stays in the app (last data) instead of falling back to the offline page.
		staleTimes: { dynamic: 300, static: 300 },
		// motion/react pulls in the complete feature bundle via `const motion = fm.motion`;
		// optimizePackageImports resolves the imports to the single modules (LazyMotion loads nothing
		// extra otherwise).
		optimizePackageImports: ['motion/react'],
	},
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
const analyzedConfig = withBundleAnalyzer(withNextIntl(nextConfig));
const sentryUploadOptions =
	process.env.SENTRY_ORG && process.env.SENTRY_PROJECT && process.env.SENTRY_AUTH_TOKEN
		? {
				org: process.env.SENTRY_ORG,
				project: process.env.SENTRY_PROJECT,
				authToken: process.env.SENTRY_AUTH_TOKEN,
				release: {
					name: process.env.SENTRY_RELEASE ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'local',
				},
				widenClientFileUpload: true,
				hideSourceMaps: true,
				telemetry: false,
				silent: !process.env.CI,
			}
		: undefined;

export default sentryUploadOptions
	? withSentryConfig(analyzedConfig, sentryUploadOptions)
	: analyzedConfig;
