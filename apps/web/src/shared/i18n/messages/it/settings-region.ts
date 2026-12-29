import type { Catalog } from '../catalog';
import type de from '../de/settings-region';

export default {
	currency: {
		label: 'Valuta',
		note: 'Gli importi e le spese fisse già inseriti mantengono la loro valuta.',
		saved: 'Valuta salvata.',
		adminOnly: 'Solo l’admin può cambiare la valuta.',
		errors: {
			subject: 'Impossibile salvare la valuta',
		},
	},
	timeZone: {
		label: 'Fuso orario',
		note: 'Determina che cosa scade oggi e quando arrivano i promemoria.',
		saved: 'Fuso orario salvato.',
		adminOnly: 'Solo l’admin può cambiare il fuso orario.',
		errors: {
			subject: 'Impossibile salvare il fuso orario',
		},
	},
} satisfies Catalog<typeof de>;
