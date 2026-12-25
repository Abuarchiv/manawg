import type { Lexicon } from './types';

export default {
	shopping: {
		units: ['x', '×', 'stk', 'stk.', 'stück', 'l', 'liter', 'ml', 'g', 'kg', 'kilo', 'kilos'],
		packaging: [
			...['packung', 'packungen', 'pck', 'pck.', 'pack', 'packs', 'päckchen', 'paket', 'pakete'],
			...['dose', 'dosen', 'flasche', 'flaschen', 'rolle', 'rollen', 'glas', 'gläser'],
			...['beutel', 'bund', 'tüte', 'tüten', 'becher', 'kiste', 'kisten', 'kasten', 'kästen'],
			...['tafel', 'tafeln', 'netz', 'netze', 'stange', 'stangen', 'tube', 'tuben'],
			...['sack', 'säcke'],
		],
		connectors: [],
		noContents: ['mit', 'ohne', 'für', 'aus', 'von', 'zum', 'zur', 'und', 'oder'],
	},
	money: { currencyWords: ['euro', 'eur'] },
	dates: {
		today: ['heute'],
		tomorrow: ['morgen'],
		dayAfterTomorrow: ['übermorgen'],
		next: ['nächste', 'nächsten', 'nächster', 'nächstes'],
		weekdayExtra: [
			['so.'],
			['mo.'],
			['di.'],
			['mi.'],
			['do.'],
			['fr.'],
			['sa', 'sa.', 'sonnabend'],
		],
		at: ['um', 'ab', 'gegen'],
		hourWords: ['uhr', 'h'],
		notTomorrow: ['guten morgen', 'am morgen', 'heute morgen'],
	},
	receipts: {
		total: ['summe', 'gesamt', 'gesamtsumme', 'gesamtbetrag', 'insgesamt', 'total', 'zu zahlen'],
		ignore: ['bar', 'gegeben', 'rückgeld', 'mwst', 'ust', 'mehrwertsteuer', 'steuer'],
		paidBy: ['bezahlt von', 'von:'],
	},
} satisfies Lexicon;
