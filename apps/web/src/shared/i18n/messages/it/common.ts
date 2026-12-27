import type { Catalog } from '../catalog';
import type de from '../de/common';
import standalone from './standalone';

export default {
	skipToContent: 'Vai al contenuto principale',
	loading: 'Caricamento…',
	reload: 'Ricarica',
	opensInNewTab: '{label} (si apre in una nuova scheda)',
	more: 'ancora {count, number}',
	unknownPerson: 'Sconosciuto',
	errors: {
		withSubject: '{subject}: {detail}',
		network: 'Controlla la connessione e riprova.',
		retry: 'Riprova tra un momento.',
		rateLimited: 'Troppe richieste. Aspetta un momento e riprova.',
		readOnly: 'L’app è in manutenzione e ora è in sola lettura. Riprova più tardi.',
		maintenance: 'L’app è in manutenzione. Riprova più tardi.',
		sessionExpired: 'La sessione è scaduta. Accedi di nuovo.',
		signInAgain: 'Accedi di nuovo.',
		wgUnavailable: 'Riapri la casa con il link attuale.',
		invalidShareCode: 'Il codice della casa non è valido.',
		authInvalidated: 'Entra di nuovo nella casa.',
		queryTooLong: 'Il termine di ricerca è troppo lungo.',
	},
	notificationWarning: {
		failed: 'Salvato. Non è stato possibile inviare tutte le notifiche push.',
		unknown: 'Salvato. Non è stato possibile confermare l’invio delle notifiche push.',
	},
	loadError: {
		withoutDetail: '{lead}.',
		withDetail: '{lead}. {detail}',
		lead: {
			expenses: 'Impossibile caricare le spese',
		},
	},
	form: {
		missing: {
			title: 'Manca il titolo.',
			text: 'Manca il testo.',
			name: 'Manca il nome.',
			days: 'Mancano le date.',
			amount: 'Manca l’importo.',
			description: 'Manca la descrizione.',
			amountDescription: 'Mancano l’importo e la descrizione.',
			split: 'La divisione non torna ancora.',
		},
		saving: 'Salvataggio…',
	},
	time: {
		unknown: standalone.time.unknownTime,
		justNow: 'proprio ora',
		minutesAgo: '{count} min fa',
		hoursAgo: '{count} h fa',
		yesterday: 'ieri',
		daysAgo: '{count, plural, one {# giorno} other {# giorni}} fa',
		minutesAhead: 'tra {count} min',
		hoursAhead: 'tra {count} h',
		tomorrow: 'domani',
		daysAhead: 'tra {count, plural, one {# giorno} other {# giorni}}',
		date: '{date}',
		todayDate: 'Oggi, {date}',
		tomorrowDate: 'Domani, {date}',
		yesterdayDate: 'Ieri, {date}',
		thisWeek: 'Questa settimana',
		lastWeek: 'La settimana scorsa',
		weekOf: 'Settimana dal giorno {date}',
	},
} satisfies Catalog<typeof de>;
