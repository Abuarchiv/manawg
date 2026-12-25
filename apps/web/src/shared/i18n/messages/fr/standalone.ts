import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Une erreur s’est produite',
		tryAgain: 'Réessayer',
		toHome: 'Aller à l’accueil',
		report: 'Signaler un problème par e-mail',
		reloadHint: 'Recharge la page.',
	},
	time: {
		unknownDate: 'Date inconnue',
		unknownTime: 'Heure inconnue',
		rangeTo: 'au',
	},
	push: {
		unreadable: 'Impossible de lire la notification.',
	},
} satisfies Catalog<typeof de>;
