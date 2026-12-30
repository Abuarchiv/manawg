import type { Catalog } from '../catalog';
import type de from '../de/settings-region';

export default {
	currency: {
		label: 'Waluta',
		note: 'Wpisane już kwoty i stałe opłaty zachowują swoją walutę.',
		saved: 'Zapisano walutę.',
		adminOnly: 'Walutę może zmienić tylko admin.',
		errors: {
			subject: 'Nie udało się zapisać waluty',
		},
	},
	timeZone: {
		label: 'Strefa czasowa',
		note: 'Od niej zależy, co wypada dzisiaj i kiedy przychodzą przypomnienia.',
		saved: 'Zapisano strefę czasową.',
		adminOnly: 'Strefę czasową może zmienić tylko admin.',
		errors: {
			subject: 'Nie udało się zapisać strefy czasowej',
		},
	},
} satisfies Catalog<typeof de>;
