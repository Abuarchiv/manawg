import type { Catalog } from '../catalog';
import type de from '../de/server-pages';

export default {
	unsubscribe: {
		statement: {
			title: 'Se désabonner du bilan mensuel',
			question: 'Te désabonner du bilan mensuel\u00a0?',
			explain:
				'Tu ne recevras plus le bilan par e-mail en début de mois. Il reste disponible dans l’appli.',
			done: 'Tu ne recevras plus le bilan mensuel par e-mail. Tu peux le réactiver dans les réglages de l’appli.',
		},
		reminders: {
			title: 'Se désabonner des rappels',
			question: 'Te désabonner des rappels sur les montants à régler\u00a0?',
			explain:
				'Tes colocataires ne pourront plus te rappeler les montants à régler par e-mail ou par push. Tes soldes restent visibles dans l’appli.',
			done: 'Tu ne recevras plus de rappels. Tu peux les réactiver dans les réglages de l’appli.',
		},
		onboarding: {
			title: 'Se désabonner des conseils de démarrage',
			question: 'Te désabonner des conseils pour configurer ta coloc\u00a0?',
			explain:
				'Tu ne recevras plus d’e-mail te rappelant d’inviter tes colocataires ou t’annonçant l’arrivée de la première personne. Rien ne change dans l’appli.',
			done: 'Tu ne recevras plus de conseils de démarrage par e-mail.',
		},
		submit: 'Se désabonner',
		hint: 'Tu peux le réactiver à tout moment dans les réglages.',
		doneTitle: 'Désabonnement confirmé',
		doneHeading: 'Désabonnement confirmé.',
		invalidTitle: 'Lien non valide',
		invalidBody:
			'Ce lien n’est pas valide ou a expiré. Modifie le réglage dans l’appli, sous Réglages.',
	},
} satisfies Catalog<typeof de>;
