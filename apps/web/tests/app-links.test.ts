import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET as appleFile } from '../src/app/.well-known/apple-app-site-association/route.ts';
import { GET as androidFile } from '../src/app/.well-known/assetlinks.json/route.ts';
import { config } from '../src/proxy.ts';
import { withEnv } from './support/env.ts';

test('an instance without its own apps answers 404, also for empty Compose values', async () => {
	for (const value of [undefined, '', ' ', ' , ']) {
		await withEnv({ APPLE_APP_ID: value?.replace(',', ''), ANDROID_CERT_SHA256: value }, () => {
			assert.equal(appleFile().status, 404);
			assert.equal(androidFile().status, 404);
		});
	}
});

test('the iPhone app claims invitation links only, never the sign-in returns', async () => {
	await withEnv({ APPLE_APP_ID: 'ABCDE12345.com.manawg.app' }, async () => {
		const res = appleFile();
		assert.equal(res.status, 200);
		assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
		const { applinks } = await res.json();
		assert.deepEqual(applinks.details, [
			{ appIDs: ['ABCDE12345.com.manawg.app'], components: [{ '/': '/invite/*' }] },
		]);
	});
});

test('the Android file lists every signing certificate', async () => {
	await withEnv({ ANDROID_CERT_SHA256: 'aa:bb, CC:DD' }, async () => {
		const res = androidFile();
		assert.equal(res.status, 200);
		const [{ target }] = await res.json();
		assert.equal(target.package_name, 'com.manawg.app');
		assert.deepEqual(target.sha256_cert_fingerprints, ['AA:BB', 'CC:DD']);
	});
});

test('the proxy leaves the files alone: no session check and no redirect', () => {
	const pages = new RegExp(`^${config.matcher[0]}$`);
	assert.ok(pages.test('/invite/token'));
	assert.ok(!pages.test('/.well-known/apple-app-site-association'));
	assert.ok(!pages.test('/.well-known/assetlinks.json'));
});
