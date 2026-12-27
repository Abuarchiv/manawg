import type { Catalog } from '../catalog';
import type de from '../de/common';
import standalone from './standalone';

export default {
	skipToContent: 'Aller au contenu principal',
	loading: 'Chargement…',
	reload: 'Recharger',
	opensInNewTab: '{label} (s’ouvre dans un nouvel onglet)',
	more: '{count, number} de plus',
	unknownPerson: 'Inconnu',
	errors: {
		withSubject: '{subject}\u00a0: {detail}',
		network: 'Vérifie ta connexion et réessaie.',
		retry: 'Réessaie dans un instant.',
		rateLimited: 'Trop de requêtes. Patiente un instant, puis réessaie.',
		readOnly: 'L’appli est en maintenance et en lecture seule. Réessaie plus tard.',
		maintenance: 'L’appli est en maintenance pour le moment. Réessaie plus tard.',
		sessionExpired: 'Ta session a expiré. Reconnecte-toi.',
		signInAgain: 'Reconnecte-toi.',
		wgUnavailable: 'Rouvre la coloc avec le lien actuel.',
		invalidShareCode: 'Le code de la coloc n’est pas valide.',
		authInvalidated: 'Rejoins à nouveau la coloc.',
		queryTooLong: 'Le terme recherché est trop long.',
	},
	notificationWarning: {
		failed: 'Enregistré. Certaines notifications push n’ont pas pu être envoyées.',
		unknown: 'Enregistré. L’envoi des notifications push n’a pas pu être confirmé.',
	},
	loadError: {
		withoutDetail: '{lead}.',
		withDetail: '{lead}. {detail}',
		lead: {
			expenses: 'Impossible de charger les dépenses',
		},
	},
	form: {
		missing: {
			title: 'Titre manquant.',
			text: 'Texte manquant.',
			name: 'Nom manquant.',
			days: 'Dates manquantes.',
			amount: 'Montant manquant.',
			description: 'Description manquante.',
			amountDescription: 'Montant et description manquants.',
			split: 'La répartition ne tombe pas encore juste.',
		},
		saving: 'Enregistrement…',
	},
	time: {
		unknown: standalone.time.unknownTime,
		justNow: 'à l’instant',
		minutesAgo: 'il y a {count} min',
		hoursAgo: 'il y a {count} h',
		yesterday: 'hier',
		daysAgo: 'il y a {count, plural, one {# jour} other {# jours}}',
		minutesAhead: 'dans {count} min',
		hoursAhead: 'dans {count} h',
		tomorrow: 'demain',
		daysAhead: 'dans {count, plural, one {# jour} other {# jours}}',
		date: '{date}',
		todayDate: 'Aujourd’hui, {date}',
		tomorrowDate: 'Demain, {date}',
		yesterdayDate: 'Hier, {date}',
		thisWeek: 'Cette semaine',
		lastWeek: 'La semaine dernière',
		weekOf: 'Semaine du {date}',
	},
} satisfies Catalog<typeof de>;
