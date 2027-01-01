import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clientContext, isAutomated, parseUserAgent } from './client-context';

const cases: Array<[string, number, string, string, string]> = [
	[
		'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
		5,
		'Safari',
		'iOS',
		'Mobile',
	],
	[
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
		5,
		'Safari',
		'iOS',
		'Tablet',
	],
	[
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36 Edg/141.0',
		0,
		'Edge',
		'Mac OS X',
		'Desktop',
	],
	[
		'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0 Mobile Safari/537.36',
		5,
		'Samsung Internet',
		'Android',
		'Mobile',
	],
	[
		'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36',
		5,
		'Chrome',
		'Android',
		'Tablet',
	],
	[
		'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36 OPR/120.0',
		0,
		'Opera',
		'Chrome OS',
		'Desktop',
	],
	[
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:144.0) Gecko/20100101 Firefox/144.0',
		0,
		'Firefox',
		'Windows',
		'Desktop',
	],
	['something else', 0, 'Other', 'Other', 'Desktop'],
];

test('the user agent only picks from fixed lists', () => {
	for (const [userAgent, touchPoints, browser, os, device] of cases) {
		assert.deepEqual(parseUserAgent(userAgent, touchPoints), { browser, os, device }, userAgent);
	}
});

test('crawlers are automated, a phone made by Cubot is not', (t) => {
	let userAgent = '';
	t.mock.getter(navigator, 'userAgent', () => userAgent);
	for (const [agent, automated] of [
		['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', true],
		['Mozilla/5.0 (compatible; bingbot/2.0)', true],
		['Mozilla/5.0 (compatible; Yahoo! Slurp)', true],
		['Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 50) Chrome/143.0 Mobile Safari/537.36', false],
	] as const) {
		userAgent = agent;
		assert.equal(isAutomated(), automated, agent);
	}
});

test('an iPhone app on the home screen is Safari, an in-app browser is not', (t) => {
	t.mock.getter(
		navigator,
		'userAgent',
		() =>
			'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
	);
	const page = globalThis as { window?: unknown; document?: unknown };
	page.document = undefined;
	t.after(() => {
		delete page.window;
		delete page.document;
	});
	for (const [matches, browser] of [
		[true, 'Safari'],
		[false, 'Other'],
	] as const) {
		page.window = { matchMedia: () => ({ matches }) };
		assert.equal(clientContext().browser, browser);
	}
});
