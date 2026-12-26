// Writes the files that cannot import the catalogs: the Supabase Auth mail templates and subjects,
// the subject lines in the Compose files and the service worker's push fallback.
// Usage: pnpm --dir apps/web i18n:generate [--check]
// --check writes nothing and exits with 1 when a file is out of date.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEFAULT_LOCALE, htmlLang, LOCALES } from '../src/shared/i18n/locale.ts';
import { STANDALONE } from '../src/shared/i18n/standalone.ts';

const ROOT = resolve(import.meta.dirname, '../../..');
const TEMPLATES = resolve(ROOT, 'supabase/templates');
const SOURCE = resolve(TEMPLATES, 'source');
const COMPOSE_FILES = ['compose.yaml', 'docker/portainer/compose.yaml'];
const WORKER = 'apps/web/public/sw.js';

/** The values Auth fills in, as the placeholders of the catalog texts name them. */
const strong = (name) => `<strong style="color:#17181A;font-weight:600;">{{ .${name} }}</strong>`;
const PLACEHOLDERS = {
	token: '{{ .Token }}',
	email: strong('Email'),
	newEmail: strong('NewEmail'),
};

/** A Go template block that picks by `.Data.locale`; the default language is the `else` branch. */
export function goLocaleChain(valueByLocale) {
	const branches = LOCALES.filter((l) => l !== DEFAULT_LOCALE && l in valueByLocale).map(
		(l, i) => `{{ ${i ? 'else if' : 'if'} eq .Data.locale "${l}" }}${valueByLocale[l]}`,
	);
	return `${branches.join('')}{{ else }}${valueByLocale[DEFAULT_LOCALE]}{{ end }}`;
}

/** A title is set large: a hyphenated word ("E-Mail-Adresse", "e-mailadres") must not break at its hyphen. */
const keepHyphenated = (text) =>
	text.replace(
		/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu,
		(word) => `<span style="white-space:nowrap;">${word}</span>`,
	);

/** Replaces `[[lang]]` and `[[authMail.x.y]]`; `catalogs` holds the auth mail texts per locale. */
export function renderSkeleton(skeleton, catalogs) {
	return skeleton.replace(/\[\[([\w.]+)\]\]/g, (marker, key) => {
		const values = LOCALES.map((locale) => {
			if (key === 'lang') return [locale, htmlLang(locale)];
			const [root, ...path] = key.split('.');
			const value = path.reduce((node, part) => node?.[part], catalogs[locale]);
			if (root !== 'authMail' || typeof value !== 'string') {
				throw new Error(`${marker} has no text in ${locale}`);
			}
			const text = key.endsWith('.title') ? keepHyphenated(value) : value;
			return [
				locale,
				text.replace(/\{(\w+)\}/g, (_, name) => {
					if (!Object.hasOwn(PLACEHOLDERS, name)) {
						throw new Error(`${marker} in ${locale} uses unknown placeholder {${name}}`);
					}
					return PLACEHOLDERS[name];
				}),
			];
		});
		return goLocaleChain(Object.fromEntries(values));
	});
}

export async function generatedFiles() {
	const catalogs = Object.fromEntries(
		await Promise.all(
			LOCALES.map(async (locale) => [
				locale,
				(await import(`../src/shared/i18n/messages/${locale}/auth-mail.ts`)).default,
			]),
		),
	);
	const files = [];

	for (const name of await readdir(SOURCE)) {
		if (!name.endsWith('.html')) continue;
		const skeleton = await readFile(resolve(SOURCE, name), 'utf8');
		files.push({ path: resolve(TEMPLATES, name), content: renderSkeleton(skeleton, catalogs) });
	}

	const subjects = JSON.parse(await readFile(resolve(SOURCE, 'subjects.json'), 'utf8'));
	for (const [name, skeleton] of Object.entries(subjects)) {
		subjects[name] = renderSkeleton(skeleton, catalogs);
		// The Compose files quote each subject with ASCII apostrophes.
		if (subjects[name].includes("'")) {
			throw new Error(`Mail subject ${name} contains ' (use ’ instead)`);
		}
	}
	files.push({
		path: resolve(TEMPLATES, 'subjects.json'),
		content: `${JSON.stringify(subjects, null, '\t')}\n`,
	});

	for (const file of COMPOSE_FILES) {
		const path = resolve(ROOT, file);
		const content = (await readFile(path, 'utf8')).replace(
			/(GOTRUE_MAILER_SUBJECTS_(\w+): )'.*'/g,
			(_, key, name) => {
				const subject = subjects[name.toLowerCase().replace('_notification', '')];
				if (!subject) throw new Error(`${file}: no subject for ${name}`);
				return `${key}'${subject}'`;
			},
		);
		files.push({ path, content });
	}

	const quote = (text) => (text.includes("'") ? JSON.stringify(text) : `'${text}'`);
	const bodies = LOCALES.map((l) => `\t${l}: ${quote(STANDALONE[l].push.unreadable)},\n`).join('');
	const path = resolve(ROOT, WORKER);
	const worker = await readFile(path, 'utf8');
	const block = /(\/\/ <i18n:push-fallback>\n)[\s\S]*?(\/\/ <\/i18n:push-fallback>)/;
	if (!block.test(worker)) throw new Error(`${WORKER}: push fallback markers are missing`);
	files.push({
		path,
		content: worker.replace(
			block,
			(_, open, close) => `${open}const PUSH_FALLBACK_BODIES = {\n${bodies}};\n${close}`,
		),
	});

	return files;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const check = process.argv.includes('--check');
	for (const { path, content } of await generatedFiles()) {
		if ((await readFile(path, 'utf8')) === content) continue;
		if (check) {
			console.error(`Out of date: ${path}`);
			process.exitCode = 1;
		} else {
			await writeFile(path, content);
			console.warn(`Wrote ${path}`);
		}
	}
}
