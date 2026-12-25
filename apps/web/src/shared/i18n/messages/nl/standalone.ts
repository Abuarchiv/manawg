import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Er is iets misgegaan',
		tryAgain: 'Opnieuw proberen',
		toHome: 'Naar de startpagina',
		report: 'Probleem melden per e-mail',
	},
	time: {
		unknownDate: 'Datum onbekend',
		unknownTime: 'Tijd onbekend',
		rangeTo: 't/m',
	},
	story: {
		replyBody: '@{name} over “{subject}”: {reply}',
	},
	push: {
		unreadable: 'De melding kon niet worden gelezen.',
	},
} satisfies Catalog<typeof de>;
