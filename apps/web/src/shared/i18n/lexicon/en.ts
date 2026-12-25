import type { Lexicon } from './types';

export default {
	shopping: {
		units: [
			...['x', '×', 'pc', 'pcs', 'l', 'litre', 'litres', 'liter', 'liters', 'ml'],
			...['g', 'kg', 'kilo', 'kilos', 'lb', 'lbs', 'oz'],
		],
		packaging: [
			...['pack', 'packs', 'roll', 'rolls', 'can', 'cans', 'bottle', 'bottles'],
			...['bag', 'bags', 'box', 'boxes', 'jar', 'jars'],
		],
		connectors: ['of'],
		noContents: ['with', 'without', 'for', 'and', 'or'],
	},
	money: { currencyWords: ['euro', 'euros', 'eur'] },
	dates: {
		today: ['today', 'tonight'],
		tomorrow: ['tomorrow'],
		dayAfterTomorrow: ['day after tomorrow'],
		next: ['next'],
		// "sun", "sat" and "wed" are words of their own, so the first two need the dot.
		weekdayExtra: [
			['sun.'],
			['mon'],
			['tue', 'tues'],
			['wed.'],
			['thu', 'thur', 'thurs'],
			['fri'],
			['sat.'],
		],
		at: ['at', 'from'],
		hourWords: ['am', 'pm', "o'clock"],
		notTomorrow: [],
	},
	receipts: {
		total: ['total', 'grand total', 'amount due', 'balance due'],
		ignore: ['cash', 'change', 'vat', 'tax'],
		paidBy: ['paid by'],
	},
} satisfies Lexicon;
