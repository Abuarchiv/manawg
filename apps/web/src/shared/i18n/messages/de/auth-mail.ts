// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'E-Mail bestätigen',
	linkHint: 'Der Link ist eine Stunde gültig. Falls der Button nicht geht:',
	legalNotice: 'Impressum',
	privacyPolicy: 'Datenschutz',
	confirmation: {
		preheaderCode: 'Dein Code zum Erstellen des Kontos. Eine Stunde gültig.',
		preheaderLink: 'Ein Klick, dann kannst du dich anmelden.',
		title: 'Bestätige deine E-Mail-Adresse.',
		codeBodyBefore: 'Gib diesen Code in der App ein, um zu bestätigen, dass ',
		codeBodyAfter: ' dir gehört. Er ist eine Stunde gültig und funktioniert nur einmal.',
		linkBodyBefore: 'Damit wir wissen, dass ',
		linkBodyAfter: ' dir gehört. Danach kannst du dich anmelden.',
		codeAlternative: 'Oder gib stattdessen diesen Code in der App ein:',
		footer: 'Du hast kein Konto erstellt? Dann ignoriere diese E-Mail, es passiert nichts.',
		subjectCode: '{token} ist dein Code zum Erstellen des Kontos',
		subject: 'Bestätige deine E-Mail-Adresse',
	},
	recovery: {
		preheader: 'Der Link ist eine Stunde gültig.',
		title: 'Neues Passwort festlegen.',
		body: 'Jemand hat für dieses Konto ein neues Passwort angefordert. Mit dem Link legst du es fest (mindestens 8 Zeichen).',
		button: 'Passwort zurücksetzen',
		footer:
			'Du hast nichts angefordert? Ignoriere diese E-Mail. Dein bisheriges Passwort bleibt gültig.',
		subject: 'Neues Passwort festlegen',
	},
	magicLink: {
		preheader: 'Gültig für eine Stunde.',
		title: 'Dein Anmeldecode.',
		body: 'Gib diesen Code in der App ein. Er ist eine Stunde gültig und funktioniert nur einmal.',
		footer: 'Du warst das nicht? Gib den Code an niemanden weiter. Dein Konto bleibt geschützt.',
		subject: '{token} ist dein Anmeldecode',
	},
	emailChange: {
		preheader: 'Beide Links sind nötig, dann gilt die neue Adresse.',
		title: 'Bestätige die Änderung deiner E-Mail-Adresse.',
		body: 'Deine ManaWG-Adresse soll von {email} zu {newEmail} wechseln. Zur Sicherheit schicken wir an beide Adressen je einen Link; die Änderung gilt, sobald beide geöffnet sind.',
		buttonHint: 'Falls der Button nicht geht:',
		footer: 'Du hast keine Änderung angefordert? Dann ignoriere diese E-Mail, es passiert nichts.',
		subject: 'Bestätige die Änderung deiner E-Mail-Adresse',
	},
	passwordChanged: {
		preheader: 'Warst du das, ist nichts weiter zu tun.',
		title: 'Dein Passwort wurde geändert.',
		body: 'Warst du das, ist nichts weiter zu tun. Wenn nicht, lege sofort über „Passwort vergessen?“ auf der Anmeldeseite ein neues Passwort fest.',
		button: 'Das war ich nicht',
		footer: 'Sicherheitshinweise senden wir immer, auch wenn du andere E-Mails abbestellt hast.',
		subject: 'Dein Passwort wurde geändert',
	},
};
