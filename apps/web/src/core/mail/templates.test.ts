import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { serverT } from '@/core/i18n/server-t';
import { formatMoney } from '@/core/utils/money';
import { DEFAULT_LOCALE, htmlLang, LOCALES, type Locale } from '@/shared/i18n/locale';
import { MAIL_DARK_STYLE, mailFontStyle, OWES, SETTLED } from './dark-mode';

// The mail footer links the operator's legal pages when the instance has them, read at load time.
process.env.NEXT_PUBLIC_LEGAL_URL = 'https://legal.example.test';
const { APP_ORIGIN } = await import('./brand-mail');
const {
	renderAccountDeletedMail,
	renderInvitationMail,
	renderMoveOutMail,
	renderReminderMail,
	renderSoloInviteFollowUpMail,
	renderSoloInviteMail,
	renderWelcomeMail,
} = await import('./templates');

const followUp = (locale: Locale) =>
	renderSoloInviteFollowUpMail({
		wgName: 'Kastanienallee',
		shareCode: 'KST48210',
		inviteUrl: `${APP_ORIGIN}/invite/aB3_-xYz09aB3_-xYz09kQ`,
		inviteDays: 14,
		unsubscribeUrl: `${APP_ORIGIN}/api/email/unsubscribe?t=f`,
		locale,
	});

// Touchpoints rules: one thought per mail, no exclamation mark, amounts in the text, button present.

const welcome = renderWelcomeMail({ firstName: 'Lina' });
const invitation = renderInvitationMail({
	inviterName: 'Lina',
	wgName: 'Kastanienallee',
	inviteToken: 'aB3_-xYz09aB3_-xYz09kQ',
	memberNames: ['Lina', 'Jonas', 'Mira'],
});
const reminder = renderReminderMail({
	wgName: 'Kastanienallee',
	shareCode: 'KST48210',
	creditorName: 'Jonas',
	amountCents: 2340,
	currency: 'EUR',
	oldestDebtAgeDays: 9,
	items: [
		{ description: 'Einkauf Edeka', date: '25.09.', cents: 1420 },
		{ description: 'Klopapier', date: '30.09.', cents: 920 },
	],
	unsubscribeUrl: `${APP_ORIGIN}/api/email/unsubscribe?t=y`,
});
const deleted = renderAccountDeletedMail();
const ALL = [
	welcome,
	invitation,
	reminder,
	deleted,
	renderSoloInviteMail({
		wgName: 'Kastanienallee',
		shareCode: 'KST48210',
		unsubscribeUrl: `${APP_ORIGIN}/api/email/unsubscribe?t=z`,
	}),
	followUp('de'),
];

test('no mail shouts: subjects and texts carry no exclamation mark', () => {
	for (const mail of ALL) {
		assert.ok(!mail.subject.includes('!'), mail.subject);
		assert.ok(!mail.text.includes('!'), mail.subject);
	}
});

test('every mail renders a full HTML document and a text body', () => {
	for (const mail of ALL) {
		assert.match(mail.html, /<!DOCTYPE html>/);
		assert.ok(mail.html.includes('manawg-lockup.png'), 'lockup in the head');
		assert.ok(mail.text.length > 40);
	}
});

test('the invitation head shows the engraving of the invitation page', () => {
	assert.ok(invitation.html.includes('/email/plate-banquet.png'));
	assert.ok(welcome.html.includes('/email/plate-house.png'));
});

test('invitation carries the invitation link, its lifetime and who is already in', () => {
	const mail = invitation;
	assert.equal(mail.subject, 'Lina lädt dich in die WG Kastanienallee ein');
	assert.ok(mail.text.includes(`${APP_ORIGIN}/invite/aB3_-xYz09aB3_-xYz09kQ`));
	assert.ok(!mail.text.includes('KST48210'));
	assert.ok(mail.text.includes('Der Link gilt 14 Tage.'));
	assert.ok(mail.text.includes('Lina, Jonas und Mira sind schon dabei.'));
	assert.ok(mail.text.includes('wir speichern sie nicht weiter'));
});

test('reminder names the creditor and amount in the subject and lists the items', () => {
	const mail = reminder;
	assert.equal(mail.subject, `Du schuldest Jonas noch ${formatMoney(2340, 'EUR')}`);
	assert.equal(mail.preheader, 'Offen seit 9 Tagen.');
	assert.ok(mail.text.includes(`Einkauf Edeka (25.09.) ${formatMoney(1420, 'EUR')}`));
	assert.ok(mail.html.includes(OWES), 'owed amount uses the debt colour');
	assert.ok(mail.text.includes(`Abbestellen: ${APP_ORIGIN}/api/email/unsubscribe?t=y`));
});

test('welcome without a name still greets and lists the three steps', () => {
	const mail = renderWelcomeMail({ firstName: null });
	assert.ok(mail.text.includes('Dein Konto ist bereit.'));
	assert.ok(mail.text.includes('3. Erste Ausgabe eintragen'));
	assert.ok(mail.text.includes(`WG einrichten: ${APP_ORIGIN}/login`));
});

test('html escapes user supplied names', () => {
	const mail = renderInvitationMail({
		inviterName: '<b>Eve</b>',
		wgName: 'WG & Co',
		inviteToken: 'aB3_-xYz09aB3_-xYz09kQ',
		memberNames: ['<b>Eve</b>'],
	});
	assert.ok(!mail.html.includes('<b>Eve</b>'));
	assert.ok(mail.html.includes('&lt;b&gt;Eve&lt;/b&gt;'));
	assert.ok(mail.html.includes('WG &amp; Co'));
});

test('every mail renders a dark mode: colour-scheme meta, dark block, the white lockup', () => {
	for (const mail of ALL) {
		assert.ok(mail.html.includes('content="light dark"'), mail.subject);
		assert.ok(mail.html.includes(MAIL_DARK_STYLE), mail.subject);
		assert.ok(mail.html.includes('manawg-lockup.png'), mail.subject);
	}
});

test('the Supabase auth templates carry the same dark block as the app mails', () => {
	const dir = new URL('../../../../../supabase/templates/', import.meta.url);
	for (const name of readdirSync(dir).filter((file) => file.endsWith('.html'))) {
		const html = readFileSync(new URL(name, dir), 'utf8');
		assert.ok(html.includes(MAIL_DARK_STYLE), name);
		assert.ok(
			html.includes(mailFontStyle().replaceAll(APP_ORIGIN, 'https://app.manawg.com')),
			name,
		);
		assert.ok(html.includes('content="light dark"'), name);
		assert.ok(html.includes('manawg-lockup.png'), name);
	}
});

test('the farewell mail states what is removed and that the name stays in WG entries', () => {
	const { text } = renderAccountDeletedMail();
	assert.match(text, /Login sowie deine Push- und Kalender-Abos sind entfernt/);
	assert.match(text, /Dein Name bleibt in den bisherigen Einträgen/);
	assert.ok(!text.includes('Anhänge'));
});

test('the plain-text welcome and farewell mails name the brand once in the first line', () => {
	for (const locale of LOCALES) {
		for (const { text } of [
			renderWelcomeMail({ firstName: 'Mika', locale }),
			renderAccountDeletedMail(locale),
		]) {
			assert.equal(text.split('\n')[0], 'ManaWG', locale);
		}
	}
	assert.equal(invitation.text.split('\n')[0], 'ManaWG');
	assert.equal(reminder.text.split('\n')[0], 'ManaWG · Kastanienallee');
});

test('reminder mail explains items that do not add up to the netted amount', () => {
	const input = {
		wgName: 'Kastanienallee',
		shareCode: 'KST48210',
		creditorName: 'Jonas',
		currency: 'EUR',
		oldestDebtAgeDays: 9,
		items: [
			{ description: 'Einkauf Edeka', date: '25.09.', cents: 1420 },
			{ description: 'Klopapier', date: '30.09.', cents: 920 },
		],
		unsubscribeUrl: `${APP_ORIGIN}/api/email/unsubscribe?t=y`,
	};
	assert.ok(!renderReminderMail({ ...input, amountCents: 2340 }).text.includes('verrechnet'));
	assert.ok(renderReminderMail({ ...input, amountCents: 1000 }).text.includes('verrechnet'));
});

test('reminder mail formats every amount in the reminder currency', () => {
	const mail = renderReminderMail({
		wgName: 'Kastanienallee',
		shareCode: 'KST48210',
		creditorName: 'Jonas',
		amountCents: 1200,
		currency: 'CHF',
		oldestDebtAgeDays: 3,
		items: [{ description: 'Fondue', date: '25.09.', cents: 1200 }],
		unsubscribeUrl: `${APP_ORIGIN}/api/email/unsubscribe?t=y`,
	});
	assert.ok(mail.subject.includes('CHF'), mail.subject);
	assert.ok(!mail.text.includes('€'), mail.text);
});

const GERMAN_WORDS =
	/\b(Einladung|Erinnerung|Konto|Dein|Deine|Abbestellen|Einstellungen|ausgleichen)\b/;

const ALL_EN = [
	renderWelcomeMail({ firstName: 'Lina', locale: 'en' }),
	renderInvitationMail({
		inviterName: 'Lina',
		wgName: 'Kastanienallee',
		inviteToken: 'aB3_-xYz09aB3_-xYz09kQ',
		memberNames: ['Lina', 'Jonas', 'Mira'],
		locale: 'en',
	}),
	renderReminderMail({
		wgName: 'Kastanienallee',
		shareCode: 'KST48210',
		creditorName: 'Jonas',
		amountCents: 2340,
		currency: 'EUR',
		oldestDebtAgeDays: 9,
		items: [{ description: 'Einkauf Edeka', date: '25 Sept', cents: 1420 }],
		unsubscribeUrl: `${APP_ORIGIN}/api/email/unsubscribe?t=y`,
		locale: 'en',
	}),
	renderAccountDeletedMail('en'),
	followUp('en'),
];

test('English mails set lang en-GB and carry no German chrome', () => {
	for (const mail of ALL_EN) {
		assert.match(mail.html, /<html lang="en-GB"/);
		assert.ok(!GERMAN_WORDS.test(mail.text), mail.subject);
		assert.ok(!mail.subject.includes('!'), mail.subject);
	}
	assert.ok(ALL_EN.every((mail) => /Legal notice|last email/.test(mail.html + mail.text)));
});

test('English invitation and reminder use the English wording and formats', () => {
	const [, invitation, reminder] = ALL_EN;
	assert.equal(invitation?.subject, 'Lina has invited you to join Kastanienallee');
	assert.ok(invitation?.text.includes('Lina, Jonas and Mira are already members.'));
	assert.equal(
		reminder?.subject,
		`You still owe Jonas ${formatMoney(2340, 'EUR', { locale: 'en' })}`,
	);
	assert.equal(reminder?.preheader, 'Open for 9 days.');
	assert.ok(reminder?.text.includes('−€23.40'));
});

test('the reminder mail names the WG the debt belongs to', () => {
	for (const locale of LOCALES) {
		const mail = renderReminderMail({
			wgName: 'WG & Co',
			shareCode: 'KST48210',
			creditorName: 'Jonas',
			amountCents: 2340,
			currency: 'EUR',
			oldestDebtAgeDays: 9,
			items: [],
			unsubscribeUrl: `${APP_ORIGIN}/api/email/unsubscribe?t=y`,
			locale,
		});
		assert.ok(mail.html.includes('WG &amp; Co'), locale);
		assert.ok(mail.text.includes('WG & Co'), locale);
	}
});

test('the reminder footer link opens the Notifications tab of the settings page', () => {
	const mail = renderReminderMail({
		wgName: 'Kastanienallee',
		shareCode: 'KST4821X',
		creditorName: 'Jonas',
		amountCents: 2340,
		currency: 'EUR',
		oldestDebtAgeDays: 9,
		items: [],
		unsubscribeUrl: `${APP_ORIGIN}/api/email/unsubscribe?t=y`,
	});
	assert.ok(mail.html.includes('/wg/KST4821X/settings#notifications'));
	assert.ok(mail.text.includes('/wg/KST4821X/settings#notifications'));
});

test('the invitation caption lists three names and counts the rest once', () => {
	const input = {
		inviterName: 'Lina',
		wgName: 'Kastanienallee',
		inviteToken: 'tok',
		memberNames: ['Lina', 'Jonas', 'Mira', 'Sam', 'Alex'],
	};
	assert.ok(
		renderInvitationMail({ ...input, locale: 'en' }).text.includes(
			'Lina, Jonas, Mira and 2 more are already members.',
		),
	);
	assert.ok(
		renderInvitationMail({ ...input, locale: 'de' }).text.includes(
			'Lina, Jonas, Mira und 2 weitere sind schon dabei.',
		),
	);
});

test('the German invitation caption says one more person in the singular', () => {
	const mail = renderInvitationMail({
		inviterName: 'Lina',
		wgName: 'Kastanienallee',
		inviteToken: 'tok',
		memberNames: ['Lina', 'Jonas', 'Mira', 'Sam'],
		locale: 'de',
	});
	assert.ok(mail.text.includes('Lina, Jonas, Mira und eine weitere Person sind schon dabei.'));
	assert.ok(!/und \w+ und /.test(mail.text));
});

test('the invitation people block keeps emoji and short names well-formed', () => {
	const mail = renderInvitationMail({
		inviterName: 'Lina',
		wgName: 'Kastanienallee',
		inviteToken: 'tok',
		memberNames: ['😀 Max', 'anna'],
	});
	assert.ok(mail.html.isWellFormed());
	assert.ok(!mail.html.includes('\uFFFD'));
	assert.ok(mail.html.includes('>😀M<'));
	assert.ok(mail.html.includes('>An<'));
});

test('German stays the default and an explicit de renders the same mail', () => {
	assert.deepEqual(renderWelcomeMail({ firstName: 'Lina', locale: 'de' }), welcome);
	assert.deepEqual(renderAccountDeletedMail('de'), deleted);
});

const SUPABASE_DIR = new URL('../../../../../supabase/templates/', import.meta.url);
const { selectLocale, selectRegistration } = (await import(
	new URL('render.mjs', SUPABASE_DIR).href
)) as {
	selectLocale: (text: string, locale: Locale) => string;
	selectRegistration: (text: string, registration: string) => string;
};

test('the Supabase auth templates render in every locale and balance every block', () => {
	const subjects = JSON.parse(
		readFileSync(new URL('subjects.json', SUPABASE_DIR), 'utf8'),
	) as Record<string, string>;
	const files = [
		...readdirSync(SUPABASE_DIR)
			.filter((file) => file.endsWith('.html'))
			.map((file) => ({ name: file, text: readFileSync(new URL(file, SUPABASE_DIR), 'utf8') })),
		...Object.entries(subjects).map(([name, text]) => ({ name, text })),
	];
	// A mail may differ for accounts created by the sign-up code; both variants must hold on their own.
	const variants = files.flatMap(({ name, text }) =>
		/\.Data\.registration/.test(text)
			? [
					{ name: `${name} (code)`, text: selectRegistration(text, 'code') },
					{ name: `${name} (other)`, text: selectRegistration(text, '') },
				]
			: [{ name, text }],
	);
	for (const { name, text } of variants) {
		const opens = text.match(/\{\{\s*if\b/g)?.length ?? 0;
		assert.equal(text.match(/\{\{\s*end\s*\}\}/g)?.length ?? 0, opens, name);
		assert.equal(text.match(/\{\{\s*else\s*\}\}/g)?.length ?? 0, opens, name);
		const rendered = new Map(LOCALES.map((locale) => [locale, selectLocale(text, locale)]));
		assert.equal(new Set(rendered.values()).size, LOCALES.length, name);
		for (const [locale, mail] of rendered) {
			if (locale !== DEFAULT_LOCALE) {
				const branches = text.split(`if eq .Data.locale "${locale}"`).length - 1;
				assert.equal(branches, opens, `${name}: ${locale}`);
				assert.ok(!/Impressum|Datenschutz/.test(mail), `${name}: ${locale}`);
			}
			assert.ok(!/\{\{\s*(if|else|end)\b/.test(mail), `${name}: ${locale}`);
			if (name.endsWith('.html')) {
				assert.ok(mail.includes(`<html lang="${htmlLang(locale)}"`), `${name}: ${locale}`);
			}
		}
	}
});

test('compose.yaml carries the same auth mail subjects as subjects.json', () => {
	const subjects = JSON.parse(
		readFileSync(new URL('subjects.json', SUPABASE_DIR), 'utf8'),
	) as Record<string, string>;
	const compose = readFileSync(new URL('../../../../../compose.yaml', import.meta.url), 'utf8');
	const fromCompose = Object.fromEntries(
		[...compose.matchAll(/GOTRUE_MAILER_SUBJECTS_(\w+): '(.*)'/g)].map(([, name, value]) => [
			(name ?? '').toLowerCase().replace('_notification', ''),
			value,
		]),
	);
	assert.deepEqual(fromCompose, subjects);
});

test('solo invite speaks the member language and carries the WG link and the unsubscribe link', () => {
	const unsubscribeUrl = `${APP_ORIGIN}/api/email/unsubscribe?t=m1.onboarding.sig`;
	const subjects = {
		de: 'Noch allein in Kastanienallee',
		en: 'Still on your own in Kastanienallee',
		es: 'Aún no hay nadie más en Kastanienallee',
	} as const;
	for (const [locale, subject] of Object.entries(subjects) as [keyof typeof subjects, string][]) {
		const mail = renderSoloInviteMail({
			wgName: 'Kastanienallee',
			shareCode: 'KST 48/210',
			unsubscribeUrl,
			locale,
		});
		assert.equal(mail.subject, subject);
		const wgLink = `${APP_ORIGIN}/wg/KST%2048%2F210`;
		for (const body of [mail.text, mail.html]) {
			assert.ok(body.includes('Kastanienallee'), `${locale}: WG name`);
			assert.ok(body.includes(wgLink), `${locale}: joining link`);
			assert.ok(body.includes(unsubscribeUrl), `${locale}: unsubscribe link`);
		}
	}
	assert.match(
		renderSoloInviteMail({ wgName: 'A', shareCode: 'B', unsubscribeUrl, locale: 'es' }).html,
		/lang="es-ES"/,
	);
});

test('move-out mail lists who the leaver owes and who owes them, per currency, in their language', () => {
	const unsubscribeUrl = `${APP_ORIGIN}/api/email/unsubscribe?t=m`;
	const mail = renderMoveOutMail({
		wgName: 'Kastanienallee',
		balances: [
			{ name: 'Jonas', amount_cents: 1250, currency: 'EUR', direction: 'owes' },
			{ name: null, amount_cents: 400, currency: 'CHF', direction: 'owed' },
		],
		unsubscribeUrl,
		locale: 'en',
	});
	assert.equal(mail.subject, 'Your move-out from Kastanienallee');
	assert.match(mail.text, /To Jonas\s+−/);
	assert.ok(mail.text.includes('−'), 'a debt carries a minus sign');
	assert.ok(mail.text.includes('From Unknown'), 'a person who left is shown as unknown');
	assert.ok(mail.html.includes(OWES) && mail.html.includes(SETTLED));
	assert.ok(mail.text.includes(unsubscribeUrl));
	const settled = renderMoveOutMail({
		wgName: 'Kastanienallee',
		balances: [],
		unsubscribeUrl,
		locale: 'en',
	});
	assert.ok(settled.text.includes('You have no open balances'));
});

test('the last solo reminder shares the invite on WhatsApp and keeps the way into the app', () => {
	const subjects = new Set<string>();
	for (const locale of LOCALES) {
		const mail = followUp(locale);
		subjects.add(mail.subject);
		const hrefs = [...mail.html.matchAll(/href="([^"]+)"/g)].map((match) =>
			(match[1] ?? '').replaceAll('&amp;', '&'),
		);
		const whatsapp = hrefs.find((href) => href.startsWith('https://wa.me/?text='));
		assert.ok(whatsapp, locale);
		const message = new URL(whatsapp).searchParams.get('text') ?? '';
		assert.ok(message.includes(`${APP_ORIGIN}/invite/aB3_-xYz09aB3_-xYz09kQ`), locale);
		assert.ok(message.includes('Kastanienallee') && message.includes('14'), locale);
		assert.ok(hrefs.includes(`${APP_ORIGIN}/wg/KST48210`), `${locale}: button into the app`);
		assert.ok(hrefs.includes(`${APP_ORIGIN}/api/email/unsubscribe?t=f`), `${locale}: unsubscribe`);
		assert.ok(mail.text.includes(whatsapp), `${locale}: WhatsApp link in the text body`);
		assert.ok(mail.text.includes(`${APP_ORIGIN}/wg/KST48210`), `${locale}: app link in the text`);
	}
	assert.equal(subjects.size, LOCALES.length, 'each language has its own subject');
});

test('the last solo reminder names the same benefit as the step after creating a flat', () => {
	for (const locale of LOCALES) {
		assert.ok(followUp(locale).text.includes(serverT(locale, 'entry')('share.why')), locale);
	}
});
