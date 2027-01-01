import type { Catalog } from '../catalog';
import type de from '../de/auth';

export default {
	sections: {
		signUp: 'Rejestracja e-mailem',
		code: 'Logowanie kodem z e-maila',
		password: 'Logowanie hasłem',
		reset: 'Zresetuj hasło',
	},
	fields: {
		email: 'Adres e-mail',
		password: 'Hasło',
		name: 'Twoje imię',
		code: '{length, number}-cyfrowy kod',
		newPassword: 'Nowe hasło',
		confirmPassword: 'Potwierdź hasło',
	},
	failure: {
		credentials:
			'Adres e-mail lub hasło są nieprawidłowe. Sprawdź wpisane dane lub zresetuj hasło.',
		unconfirmed:
			'Twój adres e-mail nie jest jeszcze potwierdzony. Otwórz link z e-maila z potwierdzeniem, a potem się zaloguj.',
		rateLimit: 'Zbyt wiele prób. Poczekaj kilka minut i spróbuj ponownie.',
		network: 'Brak połączenia z usługą logowania. Sprawdź połączenie i spróbuj ponownie.',
		weakPassword: 'Wybierz dłuższe lub inne hasło, którego nie używasz nigdzie indziej.',
		signIn: 'Nie udało się teraz dokończyć logowania. Spróbuj ponownie.',
		mail: 'Nie udało się teraz wysłać e-maila. Spróbuj ponownie.',
	},
	or: 'lub',
	validEmail: 'Wpisz prawidłowy adres e-mail.',
	mismatch: 'Hasła się różnią.',
	otherEmail: 'Użyj innego adresu e-mail',
	resendIn: 'Wyślij ponownie za {seconds, number} s',
	spamHint: 'Nic nie ma? Sprawdź folder spam.',
	signIn: {
		incomplete: 'Logowanie nie jest jeszcze zakończone. Sprawdź pocztę i spróbuj ponownie.',
		confirmationResent:
			'Jeśli ten adres czeka na potwierdzenie, e-mail został wysłany ponownie. Sprawdź też folder spam.',
		forgot: 'Nie pamiętasz hasła?',
		resend: 'Wyślij ponownie e-mail z potwierdzeniem',
		submit: 'Zaloguj się',
		password:
			'Wpisz hasło. Hasło ma co najmniej {min, plural, one {# znak} few {# znaki} many {# znaków} other {# znaku}}.',
	},
	code: {
		title: 'Wpisz kod',
		invalid: 'Wpisz {length, number}-cyfrowy kod z e-maila.',
		wrong: 'Kod jest błędny lub wygasł. Poproś o nowy.',
		rateLimit: 'Zbyt wiele prób. Poczekaj chwilę.',
		send: 'Wyślij kod e-mailem',
		sent: 'Wysłano na {email}, o ile istnieje takie konto.',
		resent: 'Kod został wysłany ponownie.',
		resendIn: 'Wyślij kod ponownie za {seconds, number} s',
		resend: 'Wyślij kod ponownie',
		submit: 'Zaloguj się',
	},
	signUp: {
		name: 'Wpisz swoje imię.',
		codeHint: 'Wyślemy ci kod e-mailem. Hasło nie jest potrzebne.',
		sent: 'Wysłano na {email}.',
		submit: 'Dalej',
		confirm: 'Utwórz konto',
	},
	reset: {
		tooShort:
			'Hasło musi mieć co najmniej {min, plural, one {# znak} few {# znaki} many {# znaków} other {# znaku}}.',
		saved: 'Hasło zapisane.',
		same: 'Nowe hasło musi być inne niż obecne.',
		failed: 'Nie udało się teraz zmienić hasła. Poproś o nowy link.',
		back: 'Wróć do logowania',
		hint: 'Co najmniej {min, plural, one {# znak} few {# znaki} many {# znaków} other {# znaku}}.',
		saving: 'Zapisywanie hasła…',
		save: 'Zapisz hasło',
		sendLink: 'Wyślij link',
		sent: 'Jeśli z adresem {email} jest powiązane konto, za chwilę przyjdzie tam link. Użyj go, aby ustawić nowe hasło.',
		resend: 'Wyślij link ponownie',
		newLink: 'Poproś o nowy link',
	},
	social: {
		signIn: 'Zaloguj się przez {provider}',
		signUp: 'Zarejestruj się przez {provider}',
		link: 'Połącz z {provider}',
		pendingSignIn: 'Rozpoczynanie logowania przez {provider}…',
		pendingLink: 'Łączenie z {provider}…',
		linkFailed: 'Nie udało się połączyć konta. Spróbuj ponownie później.',
		linkTaken: 'To konto Google należy już do innego konta ManaWG.',
		unreachable: 'Logowanie jest teraz niedostępne. Sprawdź połączenie i spróbuj ponownie.',
	},
	prompt: { noAccount: 'Nie masz jeszcze konta?', create: 'Utwórz konto' },
} satisfies Catalog<typeof de>;
