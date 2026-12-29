import type { Catalog } from '../catalog';
import type de from '../de/settings-region';

export default {
	currency: {
		label: 'Currency',
		note: 'Amounts and fixed costs already entered keep their currency.',
		saved: 'Currency saved.',
		adminOnly: 'Only the admin can change the currency.',
		errors: {
			subject: 'Currency could not be saved',
		},
	},
	timeZone: {
		label: 'Time zone',
		note: 'It decides what is due today and when reminders arrive.',
		saved: 'Time zone saved.',
		adminOnly: 'Only the admin can change the time zone.',
		errors: {
			subject: 'Time zone could not be saved',
		},
	},
} satisfies Catalog<typeof de>;
