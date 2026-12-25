import type { Catalog } from '../catalog';
import type de from '../de/auth-mail';

// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'Potwierdź e-mail',
	linkHint: 'Link jest ważny przez godzinę. Jeśli przycisk nie działa:',
	legalNotice: 'Nota prawna',
	privacyPolicy: 'Polityka prywatności',
	confirmation: {
		preheaderCode: 'Twój kod do utworzenia konta. Ważny przez godzinę.',
		preheaderLink: 'Jedno kliknięcie i możesz się zalogować.',
		kicker: 'Tworzenie konta',
		title: 'Potwierdź swój adres e-mail.',
		codeBodyBefore: 'Wpisz ten kod w aplikacji, aby potwierdzić, że adres ',
		codeBodyAfter: ' należy do ciebie. Kod jest ważny przez godzinę i działa tylko raz.',
		linkBodyBefore: 'Chcemy mieć pewność, że adres ',
		linkBodyAfter: ' należy do ciebie. Potem możesz się zalogować.',
		codeAlternative: 'Możesz też wpisać ten kod w aplikacji:',
		footer: 'To nie ty zakładasz konto? Zignoruj tę wiadomość, nic się nie stanie.',
		subjectCode: '{token} to twój kod do utworzenia konta',
		subject: 'Potwierdź swój adres e-mail',
	},
	recovery: {
		preheader: 'Link jest ważny przez godzinę.',
		kicker: 'Hasło',
		title: 'Ustaw nowe hasło.',
		body: 'Ktoś poprosił o nowe hasło do tego konta. Użyj linku, aby je ustawić (co najmniej 8 znaków).',
		button: 'Zresetuj hasło',
		footer: 'To nie twoja prośba? Zignoruj tę wiadomość. Obecne hasło nadal działa.',
		subject: 'Ustaw nowe hasło',
	},
	magicLink: {
		preheader: 'Kod jest ważny przez godzinę.',
		kicker: 'Logowanie',
		title: 'Twój kod logowania.',
		body: 'Wpisz ten kod w aplikacji. Jest ważny przez godzinę i działa tylko raz.',
		footer: 'To nie ty? Nikomu nie podawaj tego kodu. Twoje konto pozostaje chronione.',
		subject: '{token} to twój kod logowania',
	},
	emailChange: {
		preheader: 'Potrzebne są oba linki, dopiero wtedy zacznie obowiązywać nowy adres.',
		kicker: 'Zmiana e-maila',
		title: 'Potwierdź zmianę adresu e-mail.',
		body: 'Twój adres w ManaWG ma się zmienić z {email} na {newEmail}. Dla twojego bezpieczeństwa wysyłamy po jednym linku na każdy z tych adresów; zmiana zacznie obowiązywać po otwarciu obu.',
		buttonHint: 'Jeśli przycisk nie działa:',
		footer: 'To nie ty prosisz o zmianę? Zignoruj tę wiadomość, nic się nie stanie.',
		subject: 'Potwierdź zmianę adresu e-mail',
	},
	passwordChanged: {
		preheader: 'Jeśli to twoja zmiana, nie musisz nic więcej robić.',
		kicker: 'Bezpieczeństwo',
		title: 'Twoje hasło zostało zmienione.',
		body: 'Jeśli to twoja zmiana, nie musisz nic więcej robić. Jeśli nie, od razu ustaw nowe hasło za pomocą opcji „Nie pamiętasz hasła?” na stronie logowania.',
		button: 'To nie ja',
		footer:
			'Powiadomienia dotyczące bezpieczeństwa wysyłamy zawsze, nawet po rezygnacji z innych e-maili.',
		subject: 'Twoje hasło zostało zmienione',
	},
} satisfies Catalog<typeof de>;
