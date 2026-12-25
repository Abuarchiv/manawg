import type { Catalog } from '../catalog';
import type de from '../de/meta';

export default {
	brand: {
		title: 'ManaWG, aplikacja dla współlokatorów: wydatki, zakupy i grafik sprzątania',
		description:
			'W ManaWG dzielicie wydatki, organizujecie zakupy i rozdzielacie zadania w grafiku sprzątania. Aplikacja jest darmowa i działa w przeglądarce.',
	},
	manifest: {
		description:
			'Wydatki, grafik sprzątania, zakupy i tablica dla twojego mieszkania, także offline.',
		shortcutName: 'Dołącz do mieszkania',
		shortcutShortName: 'Dołącz',
		shortcutDescription: 'Dołącz do mieszkania przez link z zaproszeniem',
	},
	authReset: { title: 'Zresetuj hasło' },
	agentConsent: {
		title: 'Połącz asystenta AI',
		description: 'Zezwól asystentowi AI na dostęp do twoich mieszkań w ManaWG.',
	},
	invite: {
		title: 'Masz zaproszenie do mieszkania',
		description:
			'Dołącz do swojego mieszkania w ManaWG: wydatki, grafik sprzątania, zakupy i tablica. Za darmo, w przeglądarce.',
	},
	discover: {
		description:
			'{description} Aplikacja dla współlokatorów: wydatki, grafik sprzątania, zakupy i tablica.',
	},
	join: {
		title: 'Utwórz mieszkanie lub dołącz',
		description: 'Utwórz mieszkanie lub dołącz z zaproszeniem.',
	},
	signIn: { title: 'Logowanie' },
	notFound: { title: 'Nie znaleziono strony' },
	offline: { title: 'Offline' },
	register: {
		title: 'Utwórz konto',
		description: 'Załóż konto ManaWG, aby utworzyć mieszkanie lub do niego dołączyć.',
	},
	wg: { fallbackName: 'Mieszkanie', notFound: 'Nie znaleziono mieszkania' },
	pages: {
		recurring: 'Stałe opłaty',
		statement: 'Bilans miesięczny',
		activity: 'Aktywność',
		expenses: 'Wydatki',
		chat: 'Czat',
		shopping: 'Zakupy',
		settings: 'Ustawienia',
		import: 'Import wydatków',
		calendar: 'Kalendarz',
		reminders: 'Przypomnienia',
		pinboard: 'Tablica',
		chores: 'Grafik sprzątania',
		supplies: 'Zapasy',
	},
} satisfies Catalog<typeof de>;
