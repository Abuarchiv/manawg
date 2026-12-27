import type { Catalog } from '../catalog';
import type de from '../de/common';
import standalone from './standalone';

export default {
	skipToContent: 'Naar de hoofdinhoud',
	loading: 'Laden…',
	reload: 'Opnieuw laden',
	opensInNewTab: '{label} (opent in een nieuw tabblad)',
	more: 'nog {count, number}',
	unknownPerson: 'Onbekend',
	errors: {
		withSubject: '{subject}: {detail}',
		network: 'Controleer je verbinding en probeer het opnieuw.',
		retry: 'Probeer het zo nog eens.',
		rateLimited: 'Te veel verzoeken. Wacht even en probeer het dan opnieuw.',
		readOnly: 'De app is in onderhoud en nu alleen-lezen. Probeer het later opnieuw.',
		maintenance: 'De app is nu in onderhoud. Probeer het later opnieuw.',
		sessionExpired: 'Je sessie is verlopen. Log opnieuw in.',
		signInAgain: 'Log opnieuw in.',
		wgUnavailable: 'Open het huis opnieuw via de actuele link.',
		invalidShareCode: 'De huiscode is niet geldig.',
		authInvalidated: 'Word opnieuw lid van het huis.',
		queryTooLong: 'De zoekterm is te lang.',
	},
	notificationWarning: {
		failed: 'Opgeslagen. Niet alle pushmeldingen konden worden verzonden.',
		unknown: 'Opgeslagen. De bezorging van de pushmeldingen kon niet worden bevestigd.',
	},
	loadError: {
		withoutDetail: '{lead}.',
		withDetail: '{lead}. {detail}',
		lead: {
			expenses: 'De uitgaven konden niet worden geladen',
		},
	},
	form: {
		missing: {
			title: 'Titel ontbreekt.',
			text: 'Tekst ontbreekt.',
			name: 'Naam ontbreekt.',
			days: 'Data ontbreken.',
			amount: 'Bedrag ontbreekt.',
			description: 'Omschrijving ontbreekt.',
			amountDescription: 'Bedrag en omschrijving ontbreken.',
			split: 'De verdeling klopt nog niet.',
		},
		saving: 'Opslaan…',
	},
	time: {
		unknown: standalone.time.unknownTime,
		justNow: 'zojuist',
		minutesAgo: '{count} min geleden',
		hoursAgo: '{count} u geleden',
		yesterday: 'gisteren',
		daysAgo: '{count, plural, one {# dag} other {# dagen}} geleden',
		minutesAhead: 'over {count} min',
		hoursAhead: 'over {count} u',
		tomorrow: 'morgen',
		daysAhead: 'over {count, plural, one {# dag} other {# dagen}}',
		date: '{date}',
		todayDate: 'Vandaag, {date}',
		tomorrowDate: 'Morgen, {date}',
		yesterdayDate: 'Gisteren, {date}',
		thisWeek: 'Deze week',
		lastWeek: 'Vorige week',
		weekOf: 'Week van {date}',
	},
} satisfies Catalog<typeof de>;
