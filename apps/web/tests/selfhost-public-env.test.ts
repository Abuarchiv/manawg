import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { brotliDecompressSync } from 'node:zlib';
import { packAssets, replaceAll, replacements } from '../scripts/selfhost/public-env.mjs';

const built = [
	'const a="https://app.manawg-selfhost.invalid";',
	'fetch("https://supabase.manawg-selfhost.invalid/auth/v1")',
	'host:"app.manawg-selfhost.invalid"',
	'key:"manawg-selfhost-publishable-key"',
	'legal:"https://legal.manawg-selfhost.invalid/impressum"',
	'mail:"support@manawg-selfhost.invalid"',
].join('\n');

test('placeholders become the values of this instance', () => {
	const out = replaceAll(
		built,
		replacements({
			NEXT_PUBLIC_APP_URL: 'https://wg.example.com/',
			NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'anon-jwt',
			NEXT_PUBLIC_LEGAL_URL: 'https://example.com',
			NEXT_PUBLIC_SUPPORT_EMAIL: 'admin@example.com',
		}),
	);
	assert.equal(
		out,
		[
			'const a="https://wg.example.com";',
			'fetch("https://wg.example.com/auth/v1")',
			'host:"wg.example.com"',
			'key:"anon-jwt"',
			'legal:"https://example.com/impressum"',
			'mail:"admin@example.com"',
		].join('\n'),
	);
});

test('empty optional values fall back to the instance or stay empty', () => {
	const out = replaceAll(
		built,
		replacements({
			NEXT_PUBLIC_APP_URL: 'http://localhost',
			NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'k',
			SMTP_ADMIN_EMAIL: 'noreply@wg.example.com',
		}),
	);
	// No legal pages configured: the value is empty, so the app renders no legal links.
	assert.match(out, /legal:"\/impressum"/);
	assert.doesNotMatch(out, /manawg/);
	// Error reports stay on the instance: its sender address, never the ManaWG maintainers.
	assert.match(out, /mail:"noreply@wg\.example\.com"/);
	assert.match(out, /fetch\("http:\/\/localhost\/auth\/v1"\)/);
	assert.throws(() => replacements({}), /NEXT_PUBLIC_APP_URL is not set/);
});

test('the asset version follows the instance values, so browsers drop chunks with old ones', () => {
	const env = {
		NEXT_PUBLIC_APP_URL: 'https://wg.example.com',
		NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'k',
		SMTP_ADMIN_EMAIL: 'noreply@wg.example.com',
	};
	const version = (values: Record<string, string>) =>
		replaceAll('src="/_next/static/chunks/a.js?dpl=manawg-selfhost-config"', replacements(values));

	assert.match(version(env), /\?dpl=c[0-9a-f]{12}"$/);
	assert.equal(version(env), version({ ...env }));
	assert.notEqual(version(env), version({ ...env, NEXT_PUBLIC_SUPPORT_EMAIL: 'help@example.com' }));
});

test('scripts and styles are packed once, and again after a rewrite', async () => {
	const dir = await mkdtemp(path.join(tmpdir(), 'manawg-pack-'));
	const script = path.join(dir, 'chunks', 'a.js');
	await mkdir(path.dirname(script));
	await writeFile(script, 'old');
	await writeFile(path.join(dir, 'chunks', 'b.css'), 'a{}');
	await writeFile(path.join(dir, 'font.woff2'), '');
	const unpacked = async () => brotliDecompressSync(await readFile(`${script}.br`)).toString();

	assert.equal(await packAssets(dir), 2);
	assert.equal(await unpacked(), 'old');
	assert.equal(await packAssets(dir), 0);

	await writeFile(script, 'new');
	assert.equal(await packAssets(dir, new Set([script])), 1);
	assert.equal(await unpacked(), 'new');
});
