import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Coś poszło nie tak',
		tryAgain: 'Spróbuj ponownie',
		toHome: 'Przejdź na stronę główną',
		report: 'Zgłoś problem e-mailem',
		reloadHint: 'Odśwież stronę.',
	},
	time: {
		unknownDate: 'Data nieznana',
		unknownTime: 'Czas nieznany',
		rangeTo: '–',
	},
	push: {
		unreadable: 'Nie udało się odczytać powiadomienia.',
	},
} satisfies Catalog<typeof de>;
