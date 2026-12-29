import type { Catalog } from '../catalog';
import type de from '../de/settings-region';

export default {
	currency: {
		label: 'Moeda',
		note: 'Os valores e as despesas fixas já registados mantêm a sua moeda.',
		saved: 'Moeda guardada.',
		adminOnly: 'Só o admin pode mudar a moeda.',
		errors: {
			subject: 'Não foi possível guardar a moeda',
		},
	},
	timeZone: {
		label: 'Fuso horário',
		note: 'Define o que é para hoje e quando chegam os lembretes.',
		saved: 'Fuso horário guardado.',
		adminOnly: 'Só o admin pode mudar o fuso horário.',
		errors: {
			subject: 'Não foi possível guardar o fuso horário',
		},
	},
} satisfies Catalog<typeof de>;
