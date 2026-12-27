import type { Catalog } from '../catalog';
import type de from '../de/common';
import standalone from './standalone';

export default {
	skipToContent: 'Przejdź do głównej treści',
	loading: 'Wczytywanie…',
	reload: 'Odśwież',
	opensInNewTab: '{label} (otwiera się w nowej karcie)',
	more: 'jeszcze {count, number}',
	unknownPerson: 'Nieznana osoba',
	errors: {
		withSubject: '{subject}: {detail}',
		network: 'Sprawdź połączenie i spróbuj ponownie.',
		retry: 'Spróbuj ponownie za chwilę.',
		rateLimited: 'Zbyt wiele żądań. Poczekaj chwilę i spróbuj ponownie.',
		readOnly:
			'Trwa konserwacja i aplikacja działa teraz tylko w trybie odczytu. Spróbuj ponownie później.',
		maintenance: 'Trwa konserwacja aplikacji. Spróbuj ponownie później.',
		sessionExpired: 'Twoja sesja wygasła. Zaloguj się ponownie.',
		signInAgain: 'Zaloguj się ponownie.',
		wgUnavailable: 'Otwórz mieszkanie ponownie z aktualnego linku.',
		invalidShareCode: 'Kod mieszkania jest nieprawidłowy.',
		authInvalidated: 'Dołącz do mieszkania ponownie.',
		queryTooLong: 'Wyszukiwana fraza jest za długa.',
	},
	notificationWarning: {
		failed: 'Zapisano. Nie udało się wysłać wszystkich powiadomień push.',
		unknown: 'Zapisano. Nie udało się potwierdzić wysłania powiadomień push.',
	},
	loadError: {
		withoutDetail: '{lead}.',
		withDetail: '{lead}. {detail}',
		lead: {
			expenses: 'Nie udało się wczytać wydatków',
		},
	},
	form: {
		missing: {
			title: 'Brak tytułu.',
			text: 'Brak tekstu.',
			name: 'Brak nazwy.',
			days: 'Brak dat.',
			amount: 'Brak kwoty.',
			description: 'Brak opisu.',
			amountDescription: 'Brak kwoty i opisu.',
			split: 'Podział jeszcze się nie zgadza.',
		},
		saving: 'Zapisywanie…',
	},
	time: {
		unknown: standalone.time.unknownTime,
		justNow: 'przed chwilą',
		minutesAgo: '{count} min temu',
		hoursAgo: '{count} godz. temu',
		yesterday: 'wczoraj',
		daysAgo: '{count, plural, one {# dzień} few {# dni} many {# dni} other {# dnia}} temu',
		minutesAhead: 'za {count} min',
		hoursAhead: 'za {count} godz.',
		tomorrow: 'jutro',
		daysAhead: 'za {count, plural, one {# dzień} few {# dni} many {# dni} other {# dnia}}',
		date: '{date}',
		todayDate: 'Dziś, {date}',
		tomorrowDate: 'Jutro, {date}',
		yesterdayDate: 'Wczoraj, {date}',
		thisWeek: 'Ten tydzień',
		lastWeek: 'Zeszły tydzień',
		weekOf: 'Tydzień od {date}',
	},
} satisfies Catalog<typeof de>;
