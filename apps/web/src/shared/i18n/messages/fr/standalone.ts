import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Une erreur s’est produite',
		tryAgain: 'Réessayer',
		toHome: 'Aller à l’accueil',
		report: 'Signaler un problème par e-mail',
	},
	time: {
		unknownDate: 'Date inconnue',
		unknownTime: 'Heure inconnue',
		rangeTo: 'au',
	},
	story: {
		replyBody: '@{name} à propos de «\u00a0{subject}\u00a0»\u00a0: {reply}',
	},
	push: {
		unreadable: 'Impossible de lire la notification.',
	},
} satisfies Catalog<typeof de>;
