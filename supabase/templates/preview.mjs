// Renders the templates with sample data and screenshots them.
// Usage: node supabase/templates/preview.mjs [email] [token] [outDir] [de|en|es] [code]
// A last argument `code` renders the mails of an account created by the sign-up code.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { selectLocale, selectRegistration } from './render.mjs';

const log = (line) => process.stdout.write(`${line}\n`);

const [
	email = 'lina@posteo.de',
	token = '48291374',
	out = resolve(tmpdir(), 'manawg-mail-preview'),
	locale = 'de',
	registration = '',
] = process.argv.slice(2);
const urls = {
	'.ConfirmationURL':
		'https://your-project-ref.supabase.co/auth/v1/verify?token=8f3a1c9e4b7d&type=signup&redirect_to=https://app.manawg.com/auth/callback',
	'.SiteURL': 'https://app.manawg.com',
	'.NewEmail': 'lina.neu@posteo.de',
	'.Email': email,
};
// The pictures are only hosted after deploy; point the preview at the local files.
const imageDir = pathToFileURL(resolve(import.meta.dirname, '../../apps/web/public/email/')).href;
const render = (s) =>
	selectLocale(selectRegistration(s, registration), locale)
		.replaceAll('https://app.manawg.com/email/', `${imageDir}/`)
		.replace(/\{\{\s*slice \.Token (\d+) (\d+)\s*\}\}/g, (_, a, b) => token.slice(+a, +b))
		.replace(/\{\{\s*\.Token\s*\}\}/g, token)
		.replace(/\{\{\s*(\.\w+)\s*\}\}/g, (m, k) => urls[k] ?? m);

const dir = import.meta.dirname;
const subjects = JSON.parse(await readFile(resolve(dir, 'subjects.json'), 'utf8'));
await mkdir(out, { recursive: true });

// Playwright is a dependency of apps/web; resolve it from there.
const { chromium } = createRequire(resolve(dir, '../../apps/web/package.json'))('@playwright/test');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 680, height: 800 }, deviceScaleFactor: 2 });
for (const name of Object.keys(subjects)) {
	const html = render(await readFile(resolve(dir, `${name}.html`), 'utf8'));
	if (/\{\{/.test(html)) throw new Error(`${name}: unresolved template variable`);
	const file = resolve(out, `${name}.html`);
	await writeFile(file, html);
	await page.goto(pathToFileURL(file).href);
	await page.screenshot({ path: resolve(out, `${name}.png`), fullPage: true });
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.setViewportSize({ width: 390, height: 800 });
	await page.screenshot({ path: resolve(out, `${name}-dark.png`), fullPage: true });
	await page.emulateMedia({ colorScheme: 'light' });
	await page.setViewportSize({ width: 680, height: 800 });
	log(`${name}: ${render(subjects[name])}`);
}
await browser.close();
log(`-> ${out}`);
