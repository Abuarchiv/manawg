import type { Catalog } from '../catalog';
import type de from '../de/settings-region';

export default {
	currency: {
		label: 'Moneda',
		note: 'Los importes y gastos fijos ya apuntados conservan su moneda.',
		saved: 'Moneda guardada.',
		adminOnly: 'Solo el admin puede cambiar la moneda.',
		errors: { subject: 'No se ha podido guardar la moneda' },
	},
	timeZone: {
		label: 'Zona horaria',
		note: 'De ella depende qué toca hoy y cuándo llegan los recordatorios.',
		saved: 'Zona horaria guardada.',
		adminOnly: 'Solo el admin puede cambiar la zona horaria.',
		errors: {
			subject: 'No se ha podido guardar la zona horaria',
		},
	},
} satisfies Catalog<typeof de>;
