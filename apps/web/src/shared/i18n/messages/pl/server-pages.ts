import type { Catalog } from '../catalog';
import type de from '../de/server-pages';

export default {
	unsubscribe: {
		statement: {
			title: 'Rezygnacja z bilansu miesięcznego',
			question: 'Zrezygnować z bilansu miesięcznego?',
			explain:
				'Bilans nie będzie już przychodzić e-mailem na początku miesiąca. Nadal będzie dostępny w aplikacji.',
			done: 'Bilans miesięczny nie będzie już przychodzić e-mailem. Możesz go znów włączyć w aplikacji, w Ustawieniach.',
		},
		reminders: {
			title: 'Rezygnacja z przypomnień',
			question: 'Zrezygnować z przypomnień o zaległych kwotach?',
			explain:
				'Współlokatorzy nie będą już mogli przypominać ci o zaległych kwotach e-mailem ani powiadomieniem push. Twoje salda pozostaną widoczne w aplikacji.',
			done: 'Przypomnienia nie będą już przychodzić. Możesz je znów włączyć w aplikacji, w Ustawieniach.',
		},
		onboarding: {
			title: 'Rezygnacja ze wskazówek na początek',
			question: 'Zrezygnować ze wskazówek o konfiguracji mieszkania?',
			explain:
				'Nie dostaniesz już e-maila z przypomnieniem o zaproszeniu współlokatorów ani z informacją, że wprowadziła się pierwsza osoba. W aplikacji nic się nie zmienia.',
			done: 'Wskazówki o konfiguracji nie będą już przychodzić e-mailem.',
		},
		submit: 'Zrezygnuj',
		hint: 'W każdej chwili możesz to znów włączyć w Ustawieniach.',
		doneTitle: 'Rezygnacja przyjęta',
		doneHeading: 'Rezygnacja przyjęta.',
		invalidTitle: 'Nieprawidłowy link',
		invalidBody: 'Ten link jest nieprawidłowy lub wygasł. Zmień to w aplikacji, w Ustawieniach.',
	},
} satisfies Catalog<typeof de>;
