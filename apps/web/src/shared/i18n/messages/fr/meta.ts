import type { Catalog } from '../catalog';
import type de from '../de/meta';

export default {
	brand: {
		title: 'ManaWG, l’appli de coloc\u00a0: dépenses, courses et planning ménage',
		description:
			'Avec ManaWG, vous partagez les dépenses, organisez les courses et répartissez les tâches avec le planning ménage. L’appli est gratuite et fonctionne dans le navigateur.',
	},
	manifest: {
		description: 'Dépenses, planning ménage, courses et annonces pour ta coloc, aussi hors ligne.',
		shortcutName: 'Rejoindre une coloc',
		shortcutShortName: 'Rejoindre',
		shortcutDescription: 'Rejoindre une coloc avec un lien d’invitation',
	},
	authReset: { title: 'Réinitialiser le mot de passe' },
	agentConsent: {
		title: 'Connecter un assistant IA',
		description: 'Autorise un assistant IA à accéder à tes colocations dans ManaWG.',
	},
	invite: {
		title: 'Tu as une invitation pour une coloc',
		description:
			'Rejoins ta coloc sur ManaWG\u00a0: dépenses, planning ménage, courses et annonces. Gratuit, dans le navigateur.',
	},
	discover: {
		description:
			'{description} L’appli de coloc pour les dépenses, le ménage, les courses et les annonces.',
	},
	join: {
		title: 'Créer ou rejoindre une coloc',
		description: 'Crée une coloc ou rejoins-en une avec une invitation.',
	},
	signIn: { title: 'Se connecter' },
	notFound: { title: 'Page introuvable' },
	offline: { title: 'Hors ligne' },
	register: {
		title: 'Créer un compte',
		description: 'Crée ton compte ManaWG pour lancer ou rejoindre une coloc.',
	},
	wg: { fallbackName: 'Coloc', notFound: 'Coloc introuvable' },
	pages: {
		recurring: 'Frais fixes',
		statement: 'Bilan mensuel',
		activity: 'Activité',
		expenses: 'Dépenses',
		chat: 'Chat',
		shopping: 'Courses',
		settings: 'Réglages',
		import: 'Importer des dépenses',
		calendar: 'Calendrier',
		reminders: 'Rappels',
		pinboard: 'Annonces',
		chores: 'Planning ménage',
		supplies: 'Réserves',
	},
} satisfies Catalog<typeof de>;
