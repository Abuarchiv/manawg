import type { Lexicon } from './types';

export default {
	shopping: {
		units: [
			'x',
			'×',
			'l',
			'litro',
			'litros',
			'ml',
			'g',
			'kg',
			'kilo',
			'kilos',
			'docena',
			'docenas',
		],
		packaging: [
			...['paquete', 'paquetes', 'lata', 'latas', 'botella', 'botellas'],
			...['bolsa', 'bolsas', 'caja', 'cajas', 'bote', 'botes', 'frasco', 'frascos'],
		],
		connectors: ['de'],
		noContents: ['con', 'sin', 'para', 'y'],
	},
	money: { currencyWords: ['euro', 'euros', 'eur'] },
	dates: {
		today: ['hoy'],
		tomorrow: ['mañana'],
		dayAfterTomorrow: ['pasado mañana'],
		next: ['próximo', 'próxima', 'que viene'],
		weekdayExtra: [['dom.'], ['lun.'], ['mar.'], ['mié.'], ['jue.'], ['vie.'], ['sáb.']],
		at: ['a las', 'a la'],
		hourWords: ['h', 'horas'],
		notTomorrow: ['por la mañana', 'de la mañana', 'en la mañana', 'esta mañana'],
	},
	receipts: {
		total: ['total', 'importe total', 'total a pagar'],
		ignore: ['efectivo', 'entregado', 'cambio', 'iva'],
		paidBy: ['pagado por'],
	},
} satisfies Lexicon;
