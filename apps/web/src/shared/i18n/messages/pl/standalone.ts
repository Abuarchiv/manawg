import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Coś poszło nie tak',
		tryAgain: 'Spróbuj ponownie',
		toHome: 'Przejdź na stronę główną',
		report: 'Zgłoś problem e-mailem',
	},
	time: {
		unknownDate: 'Data nieznana',
		unknownTime: 'Czas nieznany',
		rangeTo: '–',
	},
	story: {
		replyBody: '@{name} w sprawie „{subject}”: {reply}',
	},
	push: {
		unreadable: 'Nie udało się odczytać powiadomienia.',
	},
} satisfies Catalog<typeof de>;
