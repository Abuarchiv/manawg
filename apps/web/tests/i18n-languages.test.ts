import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAnnouncementPrefill } from '../src/features/announcements/announcement-prefill';
import { parseReceipt } from '../src/features/expenses/receipt';
import { parseShoppingInput } from '../src/features/shopping/parse-shopping-input';
import type { Locale } from '../src/shared/i18n/locale';
import { parseWhen } from '../src/shared/lib/parse-when';
import { choreThing, eventThing, expenseThing, groceryThing } from '../src/shared/things';

/** The currency of a flat that writes this: złoty, lira or euro. */
const flatCurrency = (text: string) =>
	/zł|zlot|\bPLN\b/i.test(text)
		? 'PLN'
		: /₺|(?<!\p{L})(?:TL|[lL][iıİI][rR])/u.test(text)
			? 'TRY'
			: 'EUR';

/** A Wednesday. */
const NOW = new Date(2026, 11, 23, 10, 0);

/** Input, name, quantity. */
type Shopping = [string, string, string | null];
/** Input, day and time as "YYYY-MM-DD HH:MM" ("-" without a time), or null. */
type Date_ = [string, string | null];
/** Input, amount as prefilled. */
type Amount = [string, string | null];
const THINGS = {
	chore: choreThing,
	grocery: groceryThing,
	expense: expenseThing,
	event: eventThing,
};
type Thing_ = [keyof typeof THINGS, string, string | null];

interface Cases {
	shopping: Shopping[];
	dates: Date_[];
	amounts: Amount[];
	things: Thing_[];
}

const LANGUAGE_CASES: Partial<Record<Locale, Cases>> = {
	fr: {
		shopping: [
			['3 bouteilles de lait', 'lait', '3 bouteilles'],
			['500 g de farine', 'farine', '500 g'],
			['2 paquets de café', 'café', '2 paquets'],
		],
		dates: [
			['Demain à 19h', '2026-12-24 19:00'],
			['Samedi soir à 8 heures', '2026-12-26 20:00'],
			['Réunion le 5 janvier à 18h30', '2027-01-05 18:30'],
		],
		amounts: [
			['Pizza 24,50 €', '24,50'],
			['Courses : 35 euros', '35'],
		],
		things: [
			['chore', 'Sortir les poubelles', 'trashbag'],
			['grocery', 'Lait', 'milk'],
			['grocery', 'Papier toilette', 'toiletpaper'],
			['expense', 'Loyer janvier', 'keys'],
			['event', 'Anniversaire de Léa', 'cake'],
		],
	},
	it: {
		shopping: [
			['2 bottiglie di latte', 'latte', '2 bottiglie'],
			['500 g di farina', 'farina', '500 g'],
			['3 confezioni di uova', 'uova', '3 confezioni'],
		],
		dates: [
			['Domani alle 19', '2026-12-24 19:00'],
			['Sabato sera alle 8', '2026-12-26 20:00'],
			['Riunione il 5 gennaio alle 18:30', '2027-01-05 18:30'],
		],
		amounts: [
			['Pizza 24,50 €', '24,50'],
			['Spesa 35 euro', '35'],
		],
		things: [
			['chore', 'Buttare la spazzatura', 'trashbag'],
			['grocery', 'Latte', 'milk'],
			['grocery', 'Carta igienica', 'toiletpaper'],
			['expense', 'Affitto gennaio', 'keys'],
			['event', 'Compleanno di Anna', 'cake'],
		],
	},
	nl: {
		shopping: [
			['2 flessen melk', 'melk', '2 flessen'],
			['500 gram bloem', 'bloem', '500 gram'],
			['3 pakken koffie', 'koffie', '3 pakken'],
		],
		dates: [
			['Morgen om 19 uur', '2026-12-24 19:00'],
			['Zaterdagavond om 8 uur', '2026-12-26 20:00'],
			['Vergadering 5 januari om 18:30', '2027-01-05 18:30'],
		],
		amounts: [
			['Pizza 24,50 euro', '24,50'],
			['Boodschappen €35', '35'],
		],
		things: [
			['chore', 'Vuilnis buiten zetten', 'trashbag'],
			['grocery', 'Melk', 'milk'],
			['grocery', 'Wc-papier', 'toiletpaper'],
			['expense', 'Huur januari', 'keys'],
			['event', 'Verjaardag van Sanne', 'cake'],
		],
	},
	pl: {
		shopping: [
			['2 butelki mleka', 'mleka', '2 butelki'],
			['500 g mąki', 'mąki', '500 g'],
			['3 paczki kawy', 'kawy', '3 paczki'],
		],
		dates: [
			['Jutro o 19', '2026-12-24 19:00'],
			['W sobotę o 8 wieczorem', '2026-12-26 20:00'],
			['Zebranie 5 stycznia o 18:30', '2027-01-05 18:30'],
		],
		amounts: [
			['Pizza 24,50 zł', '24,50'],
			['Zakupy 35 złotych', '35'],
		],
		things: [
			['chore', 'Wynieść śmieci', 'trashbag'],
			['grocery', 'Mleko', 'milk'],
			['grocery', 'Papier toaletowy', 'toiletpaper'],
			['expense', 'Czynsz za styczeń', 'keys'],
			['event', 'Urodziny Kasi', 'cake'],
		],
	},
	pt: {
		shopping: [
			['2 garrafas de leite', 'leite', '2 garrafas'],
			['500 g de farinha', 'farinha', '500 g'],
			['3 pacotes de café', 'café', '3 pacotes'],
		],
		dates: [
			['Amanhã às 19h', '2026-12-24 19:00'],
			['Sábado à noite às 8', '2026-12-26 20:00'],
			['Reunião 5 de janeiro às 18:30', '2027-01-05 18:30'],
		],
		amounts: [
			['Pizza 24,50 €', '24,50'],
			['Compras 35 euros', '35'],
		],
		things: [
			['chore', 'Levar o lixo', 'trashbag'],
			['grocery', 'Leite', 'milk'],
			['grocery', 'Papel higiénico', 'toiletpaper'],
			['expense', 'Renda de janeiro', 'keys'],
			['event', 'Aniversário da Ana', 'cake'],
		],
	},
	tr: {
		shopping: [
			['2 şişe süt', 'süt', '2 şişe'],
			['500 g un', 'un', '500 g'],
			['3 paket kahve', 'kahve', '3 paket'],
		],
		dates: [
			["Yarın 19:00'da", '2026-12-24 19:00'],
			["Cumartesi akşamı saat 8'de", '2026-12-26 20:00'],
			['Toplantı 5 Ocak 18:30', '2027-01-05 18:30'],
		],
		amounts: [
			['Pizza 240 TL', '240'],
			['Market 35,50 lira', '35,50'],
		],
		things: [
			['chore', 'Çöpü çıkar', 'trashbag'],
			['grocery', 'Süt', 'milk'],
			['grocery', 'Tuvalet kağıdı', 'toiletpaper'],
			['expense', 'Ocak kirası', 'keys'],
			['event', "Ayşe'nin doğum günü", 'cake'],
		],
	},
};

function when(text: string, ui: Locale): string | null {
	const found = parseWhen(text, NOW, ui);
	return found && `${found.day} ${found.time ?? '-'}`;
}

function check(ui: Locale, cases: Partial<Cases>) {
	for (const [input, name, quantity] of cases.shopping ?? []) {
		assert.deepEqual(parseShoppingInput(input, ui), { name, quantity }, `${ui}: ${input}`);
	}
	for (const [input, expected] of cases.dates ?? []) {
		assert.equal(when(input, ui), expected, `${ui}: ${input}`);
	}
	for (const [input, expected] of cases.amounts ?? []) {
		assert.equal(
			buildAnnouncementPrefill(input, flatCurrency(input), ui).amountStr,
			expected,
			`${ui}: ${input}`,
		);
	}
	for (const [kind, input, expected] of cases.things ?? []) {
		assert.equal(THINGS[kind](input, ui) ?? null, expected, `${ui}: ${kind} ${input}`);
	}
}

// Flats are mixed, so a flatmate with a German interface reads the same input the same way.
for (const [language, cases] of Object.entries(LANGUAGE_CASES) as [Locale, Cases][]) {
	test(`${language}: everyday input is read with its own and with a German interface`, () => {
		check(language, cases);
		check('de', cases);
	});
}

/** Defects found by probing with native input. */
const PROBES: Partial<Record<Locale, Partial<Cases>>> = {
	fr: {
		shopping: [
			['2 bouteilles d’eau', 'eau', '2 bouteilles'],
			["1 rouleau d'essuie-tout", 'essuie-tout', '1 rouleau'],
			['20 sacs poubelle', 'sacs poubelle', '20'],
			['1 litre et demi de lait', '1 litre et demi de lait', null],
		],
		dates: [
			['Rdv le 15 à 19h', '2026-12-23 19:00'],
			['Le 12 à 20h chez moi', '2026-12-23 20:00'],
			['Proprio le 5 à 10h', '2026-12-23 10:00'],
			['Demain à 8 heures du soir', '2026-12-24 20:00'],
			['Réunion lundi prochain à 19 heures', '2026-12-28 19:00'],
			['Samedi à 19 heures 30', '2026-12-26 19:30'],
			['Mardi 19 h 30', '2026-12-29 19:30'],
			['Demain 7h et quart', '2026-12-24 07:15'],
			['Vendredi 8 h moins le quart du soir', '2026-12-25 19:45'],
			['Mardi soir à 7 heures et demie', '2026-12-29 19:30'],
			['Soirée sam. 20h', '2026-12-26 20:00'],
			['Appelle au 06 12 34 56 78 demain', '2026-12-24 -'],
			['Code 4 10 demain', '2026-12-24 -'],
		],
		amounts: [
			['Loyer 1 250 €', '1250'],
			['Resto 15€/pers, 60 € au total', '60'],
			['Courses 12€50', '12,50'],
			['J’ai payé 5 euro 50', '5,50'],
		],
		things: [
			['grocery', 'Pâte feuilletée', null],
			['expense', 'Essence', 'fuel'],
			['grocery', 'Pain au chocolat', 'croissant'],
			['event', 'Visite du proprio', 'keys'],
		],
	},
	it: {
		shopping: [
			["2 bottiglie d'acqua", 'acqua', '2 bottiglie'],
			["2 confezioni d'uova", 'uova', '2 confezioni'],
			['2 fette biscottate', 'fette biscottate', '2'],
			['20 sacchi spazzatura', 'sacchi spazzatura', '20'],
			['200 gr. parmigiano', 'parmigiano', '200 gr.'],
			['2 lt. latte', 'latte', '2 lt.'],
		],
		dates: [
			['alle 9 di stasera', '2026-12-23 21:00'],
			['alle 9 di questa sera', '2026-12-23 21:00'],
			['alle 7 di domani sera', '2026-12-24 19:00'],
			['tra le 8 e le 10 di sera', '2026-12-23 20:00'],
			['fra le 8 e le 9 di sera', '2026-12-23 20:00'],
			['tra le 8 e le 10 stasera', '2026-12-23 20:00'],
			['ci vediamo alle 9 meno 10', '2026-12-23 08:50'],
			['alle 9 meno venti', '2026-12-23 08:40'],
			['alle 8 meno cinque', '2026-12-23 07:55'],
			['alle 8 e dieci', '2026-12-23 08:10'],
			['Sab alle 21 festa', '2026-12-26 21:00'],
			['sab 21:00 festa', '2026-12-26 21:00'],
			['fra 3 giorni', '2026-12-26 -'],
			['fra due giorni', '2026-12-25 -'],
			['il 15 alle 19', '2026-12-23 19:00'],
		],
		amounts: [
			['12 € a testa, 48 € in totale', '48'],
			['9 € a testa, in tutto 36 €', '36'],
		],
		things: [
			['expense', "Cinese d'asporto", 'bowl'],
			['expense', 'Asporto', 'bowl'],
			['expense', "Pizza d'asporto", 'pizza'],
			['expense', 'Passaporto', 'receipt'],
			['expense', 'Bollette', 'kettle'],
			['expense', 'Bolletta luce', 'bulb'],
			['expense', 'Colazione al bar', 'coffee'],
			['expense', 'Caffè al bar', 'coffee'],
			['chore', 'Svuotare i cestini', 'trashbag'],
			['chore', 'Buttare il cestino', 'trashbag'],
			['grocery', 'fette biscottate', 'cookies'],
			['grocery', 'merendine', 'cookies'],
			['grocery', 'latte detergente', 'soap'],
		],
	},
	nl: {
		shopping: [['2 bossen bananen', 'bananen', '2 bossen']],
		dates: [
			['om half 9', '2026-12-23 08:30'],
			['19u30 eten', '2026-12-23 19:30'],
			['om 8u30', '2026-12-23 08:30'],
			['zaterdagnamiddag 4 uur', '2026-12-26 16:00'],
			['morgennamiddag 4 uur', '2026-12-24 16:00'],
			['zaterdag 20 uur', '2026-12-26 20:00'],
			['3 uur lang geschrobd', null],
			['Ik ben 8 uur weg', null],
			['De droger doet er 8 uur over', null],
		],
		amounts: [
			['Cadeau Lisa: 5 euro de man, samen 25 euro', '25'],
			['5 euro p.p., samen 25 euro', '25'],
			['Kosten 45,- voor de schoonmaker', '45'],
			['Pizza 12,- p.p.', '12'],
			['Taxi 30,-', '30'],
		],
		things: [
			['chore', 'Spullen ophalen', 'gloves'],
			['chore', 'Schoonmaakspullen', 'spray'],
			['expense', 'Schoonmaakspullen', 'spray'],
			['expense', 'Tuinfeest', 'disco'],
			['event', 'Huisfeest', 'disco'],
			['grocery', 'Karbonades', 'meat'],
		],
	},
	pl: {
		shopping: [
			['5 deka kawy', 'kawy', '5 deka'],
			['2 op mleka', 'mleka', '2 op'],
			['2 kg. ziemniaków', 'ziemniaków', '2 kg.'],
			['1 ltr mleka', 'mleka', '1 ltr'],
			['5 plasterków szynki', 'szynki', '5 plasterków'],
			['3 ząbki czosnku', 'czosnku', '3 ząbki'],
			['2 kawałki ciasta', 'ciasta', '2 kawałki'],
			['2 czteropaki piwa', 'piwa', '2 czteropaki'],
			['2 sześciopaki piwa', 'piwa', '2 sześciopaki'],
		],
		dates: [
			['w pt o 21', '2026-12-25 21:00'],
			['w czw o 18', '2026-12-24 18:00'],
			['w sob o 20', '2026-12-26 20:00'],
			['w śr o 17', '2026-12-30 17:00'],
			['w nd. o 11', '2026-12-27 11:00'],
			['w pt. o 19', '2026-12-25 19:00'],
			['czw 18:00 zebranie', '2026-12-24 18:00'],
			['sobota godz 15.30', '2026-12-26 15:30'],
			['godz 18', '2026-12-23 18:00'],
			['o 20 groszy drożej', null],
			['Film pt. 2 schauen', null],
		],
		amounts: [
			['Czynsz 2 000 zł', '2000'],
			['Czynsz 1 500 zł', '1500'],
			['100 zlotych za gaz', '100'],
			['po 15 zł na głowę, w sumie 60 zł', '60'],
			['po 30 zł od każdego, całość 90 zł', '90'],
		],
		things: [
			['expense', 'Biedra', 'tote'],
			['event', 'Przegląd kominiarski', 'wrench'],
			['grocery', 'por', 'leek'],
			['expense', 'Woda i ścieki', 'kettle'],
			['expense', 'Limpiar la plaza de garaje', 'receipt'],
			['chore', 'Umyć kuchenkę', 'brush'],
		],
	},
	pt: {
		dates: [
			['2ª feira limpeza', '2026-12-28 -'],
			['6ª feira jantar', '2026-12-25 -'],
			['6.ª-feira às 20h', '2026-12-25 20:00'],
			['amanhã à noitinha às 9', '2026-12-24 21:00'],
			['hoje à tardinha às 6', '2026-12-23 18:00'],
			['dia 5 às 10h', '2026-12-23 10:00'],
		],
		amounts: [['Cada um 10€, ao todo 30€', '30']],
		things: [
			['expense', 'Voos para Cabo Verde', 'suitcase'],
			['expense', 'Pastéis de nata', 'cake'],
			['grocery', 'Pastéis de nata', null],
			['expense', 'Água com gás', 'water'],
			['grocery', 'Rolos de cozinha', 'kitchenroll'],
		],
	},
	tr: {
		shopping: [
			['2 litrelik su', 'su', '2 litrelik'],
			['5 kilogramlık un', 'un', '5 kilogramlık'],
			["3 kg'lık deterjan", 'deterjan', "3 kg'lık"],
		],
		dates: [
			['yarın akşam 8', '2026-12-24 20:00'],
			['yarın sabah 10', '2026-12-24 10:00'],
			['akşam 8 de evde olun', '2026-12-23 20:00'],
			['pazar akşamı 8 gibi', '2026-12-27 20:00'],
			['bu akşam 9 buçukta film', '2026-12-23 21:30'],
			['YARIN AKŞAM 8', '2026-12-24 20:00'],
			['akşam 2 kişi', null],
			['akşam 3 arkadaş geliyor', null],
			['Akşam 2 pizza söyleyelim', null],
			['gece 2 film', null],
			['akşam 3', '2026-12-23 15:00'],
			['akşam 3 de evde olun', '2026-12-23 15:00'],
			['akşam 3 gibi', '2026-12-23 15:00'],
			['akşam 3 buçukta film', '2026-12-23 15:30'],
			["No:8 daire 5'te tamir var", null],
			["kat 3'te", null],
			["öğleden sonra 3'te", '2026-12-23 15:00'],
			["saat 8'i çeyrek geçe", null],
			["saat 8'e çeyrek kala", null],
			["akşama 8'de", '2026-12-23 20:00'],
			['Cum 19:00 yemek', '2026-12-25 19:00'],
			['Sal 18:00', '2026-12-29 18:00'],
			['Çar 18:00', '2026-12-30 18:00'],
			['Perş. 18:00', '2026-12-24 18:00'],
			["28 aralık'ta kira", '2026-12-28 -'],
			['5 ocakta', '2027-01-05 -'],
			['3 ocak', '2027-01-03 -'],
		],
		amounts: [
			['Ekmek 25 kuruş', null],
			["Doğalgaz 1.250 TL'yi bana atın", '1250'],
			["Ekmek 15 TL'lik aldım", '15'],
			["200 TL'ydi", '200'],
			["Kira 500 euro'luk", '500'],
			['Elektrik faturası ₺875,50', '875,50'],
			['İNTERNET 200 LİRA', '200'],
			['50 LİRALIK deterjan', '50'],
			['Aidat: 750 Türk lirası', '750'],
		],
		things: [
			['expense', 'Market', 'tote'],
			['expense', 'Christmas market', 'receipt'],
			['event', 'Diş randevusu', 'toothbrush'],
			['grocery', 'salça', 'tomatoes'],
			['grocery', 'biber salçası', 'pepper'],
			['chore', 'Ortalığı topla', 'sofa'],
		],
	},
};

for (const [language, cases] of Object.entries(PROBES) as [Locale, Partial<Cases>][]) {
	test(`${language}: defects found with native input stay fixed`, () => check(language, cases));
}

// The same readings for a flatmate with a German interface.
test('a German interface reads the foreign findings alike', () => {
	check('de', {
		shopping: [
			['3 bouteilles de lait', 'lait', '3 bouteilles'],
			['2 bouteilles d’eau', 'eau', '2 bouteilles'],
		],
		things: [
			['grocery', 'Pâte feuilletée', null],
			['grocery', 'Pain au chocolat', 'croissant'],
			['expense', 'Essence', 'fuel'],
			['chore', 'Umyć kuchenkę', 'brush'],
		],
	});
});

test('a bare "Pommes" is an apple for French and fries for German', () => {
	assert.equal(groceryThing('Pommes', 'fr'), 'apple');
	assert.equal(groceryThing('Pommes', 'de'), 'fries');
	assert.equal(groceryThing('Pommes', 'en'), 'fries');
});

/** The total, then the descriptions of the listed lines. */
function receipt(ui: Locale, text: string) {
	const { amountCents, merchant, lines } = parseReceipt(text, NOW, ui, flatCurrency(text));
	return { amountCents, merchant, lines: lines.map((line) => line.description) };
}

test('receipts of the new languages', () => {
	for (const ui of ['fr', 'de'] as const) {
		assert.deepEqual(
			receipt(ui, 'MONOPRIX\nCHIPS 4,30\nTOTAL A PAYER 4,30\nCARTE BLEUE 4,30').lines,
			['CHIPS', 'MONOPRIX'],
		);
	}
	for (const ui of ['it', 'de'] as const) {
		assert.equal(
			receipt(ui, 'Bar Roma\n2 Cappuccini 3,00\nTOTALE COMPLESSIVO 3,00').merchant,
			'Bar Roma',
		);
	}
	assert.deepEqual(receipt('nl', 'Dirk\nMelk 1,09\nBankpas 1,09').lines, ['Melk']);
	assert.equal(
		receipt('nl', 'Jumbo\nBier 10,00\nTotaal zonder korting 14,00\nKorting 4,00\nTotaal 10,00')
			.amountCents,
		1000,
	);
	assert.deepEqual(
		receipt('nl', 'AH\nMelk 3,50\nbetaald met pinpas 3,50\nUW VOORDEEL 1,00').lines,
		['Melk'],
	);
	for (const ui of ['pl', 'de'] as const) {
		const { lines } = parseReceipt(
			'Biedronka\nChleb 1 x4,99 4,99 C\nMleko 1 x3,49 3,49C\nJajka 1x12,99 12,99 B\nChleb 4,99C',
			NOW,
			ui,
			'EUR',
		);
		assert.deepEqual(
			lines.map((line) => line.amountCents),
			[499, 349, 1299, 499],
		);
	}
	assert.deepEqual(
		receipt('pl', 'Biedronka\nMleko 3,49\nw tym VAT 238,31\nWydano reszty 0,02\nBLIK 18,98').lines,
		['Mleko'],
	);
	for (const summary of ['Total Descontos 5,00', 'Total Poupado 5,00']) {
		assert.equal(receipt('pt', `LIDL\nArroz 3,00\nTOTAL 3,00\n${summary}`).amountCents, 300);
	}
	const turkish = parseReceipt(
		'Lezzet Lokantası\nAdana 250,00\nAyran 30,00\nHesap Toplamı: 280,00 ₺',
		NOW,
		'tr',
		'TRY',
	);
	assert.equal(turkish.amountCents, 28000);
	assert.deepEqual(
		turkish.lines.filter((line) => !line.unselected).map((line) => line.amountCents),
		[28000],
	);
	assert.deepEqual(receipt('tr', 'BİM\nDOMATES 45,90 TL\nPEYNİR 120,00 TL').lines, [
		'DOMATES',
		'PEYNİR',
	]);
	assert.equal(receipt('tr', 'BİM\nTOPLAM TUTAR\n15,00 TL').amountCents, 1500);
	assert.deepEqual(
		receipt(
			'tr',
			'BİM\nEkmek 155,90\nGENEL TOPLAM 155,90\nKREDİ KARTI 155,90\nNAKİT 200,00\nPARAÜSTÜ 10,05',
		).lines,
		['Ekmek', 'BİM'],
	);
});

// A following date is no cents value.
test('a date behind an amount is not read as cents', () => {
	for (const [ui, input, amount] of [
		['de', 'Wichteln 10 € 24.12.', '10'],
		['de', 'Geschenk 15€ 24.', '15'],
		['en', 'Secret Santa 10 euro 24.', '10'],
		['de', 'Kasse 20 euro 10.', '20'],
		['fr', 'J’ai payé 5 euro 50, merci', '5,50'],
	] as const) {
		assert.equal(buildAnnouncementPrefill(input, flatCurrency(input), ui).amountStr, amount, input);
	}
});

test('German and Spanish words next to the new exclusions keep their photo', () => {
	for (const input of ['Brik de nata', 'Bote de nata', '2 briks de nata']) {
		assert.equal(groceryThing(input, 'es'), 'milk', input);
	}
	for (const input of ['Portokosten', 'Portogebühr', 'Nachporto']) {
		assert.equal(expenseThing(input, 'de'), 'box', input);
	}
	for (const input of ['Küchenkacheln putzen', 'Küchenkasten']) {
		assert.equal(choreThing(input, 'de'), 'dishes', input);
	}
});

// A payment or tax line above the shop name is not the shop.
test('a header line with a payment word only names the shop without a better one', () => {
	for (const header of ['Bancontact', 'Barzahlung', 'EC-Cash', 'MwSt-Nr DE', 'NIF / IVA']) {
		assert.equal(receipt('de', `${header}\nAUCHAN\nTOTAL 3,00`).merchant, 'AUCHAN', header);
	}
	assert.equal(receipt('it', 'Bar Roma\nVia Roma 1\nTOTALE 3,00').merchant, 'Bar Roma');
});

// "Samen" is German for seeds, so the Dutch "samen" labels no total on a receipt.
test('a German receipt keeps its seed items', () => {
	assert.deepEqual(receipt('de', 'REWE\nChia Samen 2,99\nMilch 1,09'), {
		amountCents: 299,
		merchant: 'REWE',
		lines: ['Chia Samen', 'Milch'],
	});
	assert.deepEqual(receipt('de', 'OBI\nKresse Samen 1,49\nBlumenerde 5,99').lines, [
		'Kresse Samen',
		'Blumenerde',
	]);
});

test('"samen" names the total of a post only where it opens the clause', () => {
	for (const ui of ['nl', 'de'] as const) {
		for (const [input, amount] of [
			['Cadeau Lisa: 5 euro de man, samen 25 euro', '25'],
			['5 euro p.p. en samen 25 euro', '5'],
			['Blumenerde 12 € und Kresse Samen 3 €', '12'],
			['Blumenerde 12 €, Samen 3 €', '12'],
		] as const) {
			assert.equal(
				buildAnnouncementPrefill(input, flatCurrency(input), ui).amountStr,
				amount,
				`${ui}: ${input}`,
			);
		}
	}
});

// Polish BLIK is a payment, a Dutch "blik" is a can.
test('"BLIK" is a payment only on a line of its own', () => {
	for (const ui of ['nl', 'pl', 'de'] as const) {
		assert.deepEqual(
			receipt(ui, 'Jumbo\nBLIK TOMATEN 0,89\nBrood 2,00\nTotaal 2,89').lines,
			['BLIK TOMATEN', 'Brood', 'Jumbo'],
			ui,
		);
		for (const payment of ['BLIK 18,98', 'BLIK: 18,98 PLN', 'BLIK 18,98 zł']) {
			assert.deepEqual(receipt(ui, `Żabka\nMleko 3,49\n${payment}`).lines, ['Mleko'], payment);
		}
	}
});

// Spanish "Sal" means "leave", not Turkish Tuesday.
test('a Spanish imperative is no Turkish weekday', () => {
	for (const ui of ['es', 'tr', 'de'] as const) {
		assert.equal(when('Sal a las 20:00', ui), '2026-12-23 20:00', ui);
		assert.equal(when('Sal 18:00', ui), '2026-12-29 18:00', ui);
		assert.equal(when('Sal saat 18:00', ui), '2026-12-29 18:00', ui);
	}
});

test('cents before a full stop are read where they can be no day of the month', () => {
	for (const ui of ['fr', 'de'] as const) {
		assert.deepEqual(
			buildAnnouncementPrefill('J’ai payé 5 euro 50.', flatCurrency('J’ai payé 5 euro 50.'), ui),
			{
				title: 'J’ai payé',
				amountStr: '5,50',
			},
		);
		assert.equal(
			buildAnnouncementPrefill('Kasse 20 euro 31.', flatCurrency('Kasse 20 euro 31.'), ui)
				.amountStr,
			'20',
		);
	}
});

test('a plain space groups thousands only where the interface writes it so', () => {
	for (const ui of ['fr', 'pl', 'pt'] as const) {
		assert.equal(
			buildAnnouncementPrefill('Loyer 1 250 €', flatCurrency('Loyer 1 250 €'), ui).amountStr,
			'1250',
			ui,
		);
	}
	for (const ui of ['de', 'en'] as const) {
		for (const input of ['Zimmer 2 150 € Kaution', 'Room 4 200 euros']) {
			assert.deepEqual(buildAnnouncementPrefill(input, flatCurrency(input), ui), {
				title: input,
				amountStr: null,
			});
		}
		// No number starts with a zero, and a no-break space is only ever typed inside one.
		assert.equal(
			buildAnnouncementPrefill('Czynsz 2 000 zł', flatCurrency('Czynsz 2 000 zł'), ui).amountStr,
			'2000',
			ui,
		);
		assert.equal(
			buildAnnouncementPrefill('Miete 1\u00A0250 €', flatCurrency('Miete 1\u00A0250 €'), ui)
				.amountStr,
			'1250',
			ui,
		);
	}
});

test('the French subtotal without a hyphen is not the total', () => {
	const probe =
		'MONOPRIX\n2 x COCA 3,00\nCHIPS 1,80\nSOUS TOTAL 4,80\nREMISE FIDELITE -0,50\nTOTAL A PAYER 4,30\nCARTE BLEUE 4,30\nTVA 20% 0,72';
	for (const ui of ['fr', 'de'] as const) {
		assert.equal(receipt(ui, probe).amountCents, 430, ui);
	}
});
