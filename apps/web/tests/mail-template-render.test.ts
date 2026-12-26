import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
	renderTemplate,
	selectLocale,
	selectRegistration,
} from '../../../supabase/templates/render.mjs';
import { LOCALES, type Locale } from '../src/shared/i18n/locale';
import messages from '../src/shared/i18n/messages';

const footer =
	'<a href="https://app.manawg.com" style="x">app.manawg.com</a> &nbsp; ' +
	'<a href="https://manawg.com/impressum" style="x">{{ if eq .Data.locale "en" }}Legal notice{{ else }}Impressum{{ end }}</a> &nbsp; ' +
	'<a href="https://manawg.com/datenschutz" style="x">Datenschutz</a>';

test('the footer points at the app and legal pages of the instance', () => {
	const out = renderTemplate(footer, 'https://wg.example.com', 'https://example.com');
	assert.match(out, /href="https:\/\/wg\.example\.com"[^>]*>wg\.example\.com</);
	assert.match(out, /href="https:\/\/example\.com\/impressum"/);
	assert.match(out, /href="https:\/\/example\.com\/datenschutz"/);
	assert.doesNotMatch(out, /manawg\.com/);
});

test('without legal pages the footer keeps only the app link', () => {
	const out = renderTemplate(footer, 'https://wg.example.com', null);
	assert.equal(out, '<a href="https://wg.example.com" style="x">wg.example.com</a>');
});

test('every pushed template loses its legal links on an instance without legal pages', () => {
	const dir = new URL('../../../supabase/templates/', import.meta.url);
	for (const name of readdirSync(dir).filter((file) => file.endsWith('.html'))) {
		const out = renderTemplate(
			readFileSync(new URL(name, dir), 'utf8'),
			'https://wg.example.com',
			null,
		);
		assert.doesNotMatch(out, /manawg\.com\/(?:impressum|datenschutz)/, name);
		assert.match(out, /href="https:\/\/wg\.example\.com"[^>]*>wg\.example\.com</, name);
	}
});

test('the password-changed mail only promises what the app does', () => {
	const html = readFileSync(
		new URL('../../../supabase/templates/password_changed.html', import.meta.url),
		'utf8',
	);
	assert.match(html, /<a href="\{\{ \.SiteURL \}\}\/login"/);
	for (const locale of LOCALES) {
		const text = selectLocale(html, locale);
		assert.doesNotMatch(text, /sign out all sessions|sperren wir alle Sitzungen/i);
	}
	const spaces = (text: string) => text.replaceAll('&nbsp;', ' ').replaceAll('\u00a0', ' ');
	for (const locale of LOCALES) {
		const button = spaces(messages[locale].auth.signIn.forgot);
		assert.ok(spaces(selectLocale(html, locale)).includes(button), `${locale}: ${button}`);
	}
});

test('the email-change mail names both addresses and says both links are needed', () => {
	const html = readFileSync(
		new URL('../../../supabase/templates/email_change.html', import.meta.url),
		'utf8',
	);
	const subjects = JSON.parse(
		readFileSync(new URL('../../../supabase/templates/subjects.json', import.meta.url), 'utf8'),
	);
	const both: Record<Locale, RegExp> = {
		de: /beide/,
		en: /both/,
		es: /los dos/,
		fr: /les deux/,
		it: /entrambi/,
		nl: /beide/,
		pl: /obu/,
		pt: /os dois/,
		tr: /ikisi de/,
	};
	for (const locale of LOCALES) {
		const text = selectLocale(html, locale);
		assert.match(text, /\{\{ \.Email \}\}/);
		assert.match(text, /\{\{ \.NewEmail \}\}/);
		assert.match(text, both[locale]);
	}
	assert.doesNotMatch(
		subjects.email_change,
		/neue E-Mail-Adresse|new email address|nueva dirección de correo/,
	);
});

test('the confirmation mail of a code registration has the code and no link that would burn it', () => {
	const html = readFileSync(
		new URL('../../../supabase/templates/confirmation.html', import.meta.url),
		'utf8',
	);
	const subjects = JSON.parse(
		readFileSync(new URL('../../../supabase/templates/subjects.json', import.meta.url), 'utf8'),
	);
	for (const locale of LOCALES) {
		const code = selectLocale(selectRegistration(html, 'code'), locale);
		assert.match(code, /\{\{ \.Token \}\}/);
		assert.doesNotMatch(code, /ConfirmationURL/);
		assert.doesNotMatch(code, /\{\{ (?:if|else|end)/);
		const other = selectLocale(selectRegistration(html, ''), locale);
		assert.match(other, /href="\{\{ \.ConfirmationURL \}\}"/);
		assert.match(other, /\{\{ \.Token \}\}/);
		const subject = selectLocale(selectRegistration(subjects.confirmation, 'code'), locale);
		assert.match(subject, /^\{\{ \.Token \}\}/);
		assert.doesNotMatch(
			selectLocale(selectRegistration(subjects.confirmation, ''), locale),
			/Token/,
		);
	}
});
