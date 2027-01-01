import type { Catalog } from '../catalog';
import type de from '../de/settings-region';

export default {
	currency: {
		label: 'Devise',
		note: 'Les montants et frais fixes déjà saisis gardent leur devise.',
		saved: 'Devise enregistrée.',
		adminOnly: 'Seul l’admin peut changer la devise.',
		errors: { subject: 'Impossible d’enregistrer la devise' },
	},
	timeZone: {
		label: 'Fuseau horaire',
		note: 'Il détermine ce qui est à faire aujourd’hui et l’heure des rappels.',
		saved: 'Fuseau horaire enregistré.',
		adminOnly: 'Seul l’admin peut changer le fuseau horaire.',
		errors: {
			subject: 'Impossible d’enregistrer le fuseau horaire',
		},
	},
} satisfies Catalog<typeof de>;
