import type { Catalog } from '../catalog';
import type de from '../de/settings-region';

export default {
	currency: {
		label: 'Valuta',
		note: 'Bedragen en vaste lasten die al zijn ingevoerd houden hun valuta.',
		saved: 'Valuta opgeslagen.',
		adminOnly: 'Alleen de beheerder kan de valuta wijzigen.',
		errors: {
			subject: 'Valuta niet opgeslagen',
		},
	},
	timeZone: {
		label: 'Tijdzone',
		note: 'Die bepaalt wat vandaag aan de beurt is en wanneer herinneringen komen.',
		saved: 'Tijdzone opgeslagen.',
		adminOnly: 'Alleen de beheerder kan de tijdzone wijzigen.',
		errors: {
			subject: 'Tijdzone niet opgeslagen',
		},
	},
} satisfies Catalog<typeof de>;
