import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAnnouncementPrefill } from '../src/features/announcements/announcement-prefill';
import { parseReceipt } from '../src/features/expenses/receipt';
import { parseShoppingInput } from '../src/features/shopping/parse-shopping-input';
import type { Locale } from '../src/shared/i18n/locale';
import { parseWhen } from '../src/shared/lib/parse-when';
import { choreThing, eventThing, expenseThing, groceryThing } from '../src/shared/things/index';
import { postThing } from '../src/shared/things/post-thing';

/** The currency of a flat that writes this: złoty, lira or euro. */
const flatCurrency = (text: string) =>
	/zł|zlot|\bPLN\b/i.test(text)
		? 'PLN'
		: /₺|(?<!\p{L})(?:TL|[lL][iıİI][rR])/u.test(text)
			? 'TRY'
			: 'EUR';

// A word one lexicon adds must not fire on text written in another language.

const NOW = {
	// A Friday, and the Thursday before it.
	fri: new Date(2026, 11, 25, 12),
	thu: new Date(2026, 11, 24, 12),
};

// Input, interface language, day and time (null: neither), the day the text is read on.
const WHEN: readonly (readonly [string, Locale, string | null, (keyof typeof NOW)?])[] = [
	['Wo um 19 Uhr?', 'de', '2026-12-25 19:00'],
	['Wo 19 Uhr Treffen?', 'de', '2026-12-25 19:00'],
	['Wo 19u eten', 'nl', '2026-12-30 19:00'],
	['wo. 19 uur', 'de', '2026-12-30 19:00'],
	['Treffen am Dom 19 Uhr', 'de', '2026-12-25 19:00'],
	['Dom alle 20:00', 'it', '2026-12-27 20:00'],
	['dom. 20:00', 'de', '2026-12-27 20:00'],
	['Ich tue das morgen', 'de', '2026-12-26'],
	['Ich tue mein Bestes', 'de', null],
	['Tue 8pm', 'de', '2026-12-29 20:00'],
	['tues at 7pm', 'en', '2026-12-29 19:00'],
	['Wir sind alle 9 dabei', 'de', null],
	['Habt ihr alle 10 bezahlt?', 'de', null],
	['Morgen alle 8 helfen', 'de', '2026-12-26'],
	['alle 8', 'it', '2026-12-25 08:00'],
	['domani alle 8', 'de', '2026-12-26 08:00'],
	['cena alle 20', 'de', '2026-12-25 20:00'],
	['alle 19:30', 'de', '2026-12-25 19:30'],
	['Wir 8 alle 19 Uhr in der Küche', 'de', '2026-12-25 19:00'],
	['dalle 8 alle 10 di sera', 'de', '2026-12-25 20:00'],
	['8 alle 19 Uhr', 'it', '2026-12-25 08:00'],
	['Ab Mai 3er WG gesucht', 'de', null],
	['Im März 2er Zimmer frei', 'de', null],
	['Im Juni 6er Träger Bier holen', 'de', null],
	['le 1er mai', 'fr', '2027-05-01'],
	['Um 19 man sieht sich', 'de', '2026-12-25 19:00'],
	['om 10 man', 'nl', null],
	['Um 19 ans Essen denken', 'de', '2026-12-25 19:00'],
	['vers 10 ans', 'fr', null],
	['Um 19 Chili essen', 'de', '2026-12-25 19:00'],
	['alle 19 chili', 'it', null],
	['Treffen um 19 lt. Max', 'de', '2026-12-25 19:00'],
	['Um 19 net vergessen', 'de', '2026-12-25 19:00'],
	['om 8 netjes', 'nl', null],
	['Um 10 Bote kommt', 'de', '2026-12-25 10:00'],
	['a las 10 botes', 'es', null],
	['Um 19 Tablette nehmen', 'de', '2026-12-25 19:00'],
	['vers 19 tablettes', 'fr', null],
	['Morgen um 8 PC aufbauen', 'de', '2026-12-26 08:00'],
	['Ich bringe 2 Set Bettwäsche mit', 'de', null],
	['Neues Messer Set 5 teilig', 'de', null],
	['Bitte 1 Set Handtücher kaufen', 'de', null],
	['3 Set', 'it', '2027-09-03'],
	['1 Set', 'pt', '2027-09-01'],
	['Do 8pm or 9pm work?', 'en', '2026-12-25 20:00'],
	['Do 8pm or 9pm work?', 'de', '2026-12-31 20:00'],
	['Picking up Ma at 6pm', 'en', '2026-12-25 18:00'],
	['Drinks with Sal 8pm', 'en', '2026-12-25 20:00'],
	['Car 7pm, who needs a lift?', 'en', '2026-12-25 19:00'],
	['Car 8pm', 'de', '2026-12-25 20:00'],
	['Per 18:00', 'de', '2026-12-25 18:00'],
	['Per 18:00', 'tr', '2026-12-31 18:00'],
	['Per, 20:00', 'tr', '2026-12-31 20:00'],
	['Sa um 10', 'de', '2026-12-26 10:00'],
	['Sa ab 18 Party', 'de', '2026-12-26 18:00'],
	['Sa um 10.', 'de', '2026-12-26 10:00'],
	['am Sa', 'de', '2026-12-26'],
	['bis Sa', 'de', '2026-12-26'],
	['nächsten Sa', 'de', '2026-12-26'],
	['Sa Abend', 'de', '2026-12-26'],
	['Tue at 7', 'en', '2026-12-29 07:00'],
	['Mon at 6', 'en', '2026-12-28'],
	['next Mon', 'en', '2026-12-28'],
	['this Mon', 'en', '2026-12-28'],
	['see you Mon', 'en', '2026-12-28'],
	['Trash on Mon', 'en', '2026-12-28'],
	['next Tue', 'en', '2026-12-29'],
	['On tue le temps', 'fr', null],
	['Drinks with Mo 7pm', 'en', '2026-12-25 19:00'],
	['Mo 19 Uhr', 'en', '2026-12-28 19:00'],
	['Dinner with Dom 8pm', 'en', '2026-12-25 20:00'],
	['Tea with Di 4pm', 'en', '2026-12-25 16:00'],
	['Set 2 alarms', 'en', null],
	['Out 3 nights next week', 'en', null],
	['5 Out', 'pt', '2027-10-05'],
	['Cooking for fewer as 9 of us are sick', 'en', null],
	['às 9', 'pt', '2026-12-25 09:00'],
	['Meet at 7 man, bring beer', 'en', '2026-12-25 07:00'],
	['Ven a las 20:00 a cenar', 'es', '2026-12-24 20:00', 'thu'],
	['Ven 20h', 'fr', '2026-12-25 20:00', 'thu'],
	['Mar a las 20:00 recoge las llaves', 'es', '2026-12-24 20:00', 'thu'],
	['Mar 20h', 'fr', '2026-12-29 20:00'],
	['Pon a las 8:00 la lavadora', 'es', '2026-12-24 08:00', 'thu'],
	['Pon o 8:00', 'pl', '2026-12-28 08:00'],
	['Paz a las 8:00 trae el paquete', 'es', '2026-12-24 08:00', 'thu'],
	['Paz 15:00', 'tr', '2026-12-27 15:00'],
	['El Sr. 3º B tiene nuestro paquete', 'es', null],
	['Avisar al Sr. 612345678 por la caldera', 'es', null],
	['śr. 19:00', 'de', '2026-12-30 19:00'],
	['Mañana a las 10 un técnico revisa la caldera', 'es', '2026-12-26 10:00'],
	['A las 10 un técnico', 'es', '2026-12-25 10:00'],
	['Mañana a las 8 saco la basura', 'es', '2026-12-26 08:00'],
	['Fiesta el sábado a las 9 barra libre', 'es', '2026-12-26 09:00'],
	['às 10 un', 'pt', null],
	['Mon colis arrive à 18h', 'fr', '2026-12-25 18:00'],
	['Mon frère passe ce week-end', 'fr', null],
	['Mon 6pm', 'en', '2026-12-28 18:00'],
	['Ça me tue ce bruit', 'fr', null],
	['Paul a oublié sa clé', 'fr', null],
	['Sa 19 Uhr', 'en', '2026-12-26 19:00'],
	['sa. 19 Uhr', 'fr', '2026-12-26 19:00'],
	['Qui vers 19h pour la vaisselle ?', 'fr', '2026-12-25 19:00'],
	['Qui às 20:00', 'pt', '2026-12-31 20:00'],
	['Car vers 19h je pars', 'fr', '2026-12-25 19:00'],
	['Çar 19:00', 'de', '2026-12-30 19:00'],
	['Merci Dom, 19h ça me va', 'fr', '2026-12-25 19:00'],
	['Tu as 8 messages de Paul', 'fr', null],
	['On dîne à 19 h 30 mes amis', 'fr', '2026-12-25 19:30'],
	['Vers 19 mes parents arrivent', 'fr', '2026-12-25 19:00'],
	['Vers 19 mes parents arrivent', 'de', '2026-12-25 19:00'],
	['1 mês', 'pt', null],
	['Quelqu’un a le moule rond 18 cm ?', 'fr', null],
	['rond 8', 'nl', '2026-12-25 08:00'],
	['Paul est allé 12 rue de la Gare', 'fr', null],
	['Per 2 ore manca l’acqua', 'it', null],
	['Ma alle 20:00 ci siete?', 'it', '2026-12-25 20:00'],
	['Ma 3 ore per una doccia?!', 'it', null],
	['Qui alle 20:00 si mangia', 'it', '2026-12-25 20:00'],
	['Qua alle 8:00 passa il camion', 'it', '2026-12-25 08:00'],
	['Do alle 8:00 la pappa al gatto', 'it', '2026-12-25 08:00'],
	['Mo alle 8:00 esco', 'it', '2026-12-25 08:00'],
	['Di 2 ore il ritardo del tecnico', 'it', null],
	['Chi lo sa alle 20?', 'it', '2026-12-25 20:00'],
	['Le tue 2 ore di pulizie', 'it', null],
	['Domani alle 8 avrò ospiti', 'it', '2026-12-26 08:00'],
	['Domani alle 8 un tecnico viene', 'it', '2026-12-26 08:00'],
	['Domani alle 9 posta e banca', 'it', '2026-12-26 09:00'],
	['Per 2 ore manca l’acqua', 'de', null],
	['Ma alle 20:00 ci siete?', 'de', '2026-12-25 20:00'],
	['Ma 3 ore per una doccia?!', 'de', null],
	['Qui alle 20:00 si mangia', 'de', '2026-12-25 20:00'],
	['Qua alle 8:00 passa il camion', 'de', '2026-12-25 08:00'],
	['Do alle 8:00 la pappa al gatto', 'de', '2026-12-25 08:00'],
	['Mo alle 8:00 esco', 'de', '2026-12-25 08:00'],
	['Di 2 ore il ritardo del tecnico', 'de', null],
	['Chi lo sa alle 20?', 'de', '2026-12-25 20:00'],
	['Le tue 2 ore di pulizie', 'de', null],
	['Domani alle 8 avrò ospiti', 'de', '2026-12-26 08:00'],
	['Domani alle 8 un tecnico viene', 'de', '2026-12-26 08:00'],
	['Domani alle 9 posta e banca', 'de', '2026-12-26 09:00'],
	['10 avro', 'tr', null],
	['Feest om 8 op het balkon', 'nl', '2026-12-25 08:00'],
	['Morgen om 8 op het dakterras', 'nl', '2026-12-26 08:00'],
	['Morgen om 8 pc ophalen', 'nl', '2026-12-26 08:00'],
	['Morgen om 8 glas wegbrengen', 'nl', '2026-12-26 08:00'],
	['Morgen om 8 mn kamer verven', 'nl', '2026-12-26 08:00'],
	['Mag 1 vriend blijven slapen?', 'nl', null],
	['Mag 5 vrienden uitnodigen?', 'nl', null],
	['Set 4 glazen gekocht', 'nl', null],
	['Neem alle 8 stoelen mee', 'nl', null],
	['Wie heeft alle 10 gezien?', 'nl', null],
	['Vers 10 broodjes gehaald bij de bakker', 'nl', null],
	['Per 23:00 geen muziek meer', 'nl', '2026-12-25 23:00'],
	['Per 1 uur wisselen we', 'nl', '2026-12-25 01:00'],
	['Feest om 8 op het balkon', 'de', '2026-12-25 08:00'],
	['Morgen om 8 op het dakterras', 'de', '2026-12-26 08:00'],
	['Morgen om 8 pc ophalen', 'de', '2026-12-26 08:00'],
	['Morgen om 8 glas wegbrengen', 'de', '2026-12-26 08:00'],
	['Morgen om 8 mn kamer verven', 'de', '2026-12-26 08:00'],
	['Mag 1 vriend blijven slapen?', 'de', null],
	['Mag 5 vrienden uitnodigen?', 'de', null],
	['Set 4 glazen gekocht', 'de', null],
	['Neem alle 8 stoelen mee', 'de', null],
	['Wie heeft alle 10 gezien?', 'de', null],
	['Vers 10 broodjes gehaald bij de bakker', 'de', null],
	['Per 23:00 geen muziek meer', 'de', '2026-12-25 23:00'],
	['Per 1 uur wisselen we', 'de', '2026-12-25 01:00'],
	['Morgen om 7 tafel dekken', 'nl', '2026-12-26 07:00'],
	['Zaterdag om 9 kasten in elkaar zetten', 'nl', '2026-12-26 09:00'],
	['Morgen om 7 tafel dekken', 'de', '2026-12-26 07:00'],
	['Zaterdag om 9 kasten in elkaar zetten', 'de', '2026-12-26 09:00'],
	['3 Mag', 'nl', '2027-05-03'],
	['Naczynia są brudne', 'pl', null],
	['Klucze są u sąsiadki', 'pl', null],
	['Za 2h będę w domu', 'pl', null],
	['Za 2 godz będzie hydraulik', 'pl', null],
	['Do 18:00 proszę wystawić śmieci', 'pl', '2026-12-25 18:00'],
	['Ma 18:00 przyjść hydraulik', 'pl', '2026-12-25 18:00'],
	['Dom od 18:00 wolny', 'pl', '2026-12-25 18:00'],
	['Dom o 18:00 pusty, wracam później', 'pl', '2026-12-25 18:00'],
	['O 20 kasa za czynsz ma być na koncie', 'pl', '2026-12-25 20:00'],
	['Naczynia są brudne', 'de', null],
	['Klucze są u sąsiadki', 'de', null],
	['Za 2h będę w domu', 'de', null],
	['Za 2 godz będzie hydraulik', 'de', null],
	['Ma 18:00 przyjść hydraulik', 'de', '2026-12-25 18:00'],
	['Dom od 18:00 wolny', 'de', '2026-12-25 18:00'],
	['Dom o 18:00 pusty, wracam później', 'de', '2026-12-25 18:00'],
	['O 20 kasa za czynsz ma być na koncie', 'de', '2026-12-25 20:00'],
	['Są 2h opóźnienia', 'pl', null],
	['Mi 19:00 pasuje', 'pl', '2026-12-25 19:00'],
	['Mi 19:00', 'de', '2026-12-30 19:00'],
	['Treino com o PT 18h', 'pt', '2026-12-25 18:00'],
	['Pt 18:00', 'pl', '2027-01-01 18:00'],
	['Ligar ao Sr. 912 345 678', 'pt', null],
	['Falar com o Sr 10h sobre a renda', 'pt', '2026-12-25 10:00'],
	['O Sá paga a internet', 'pt', null],
	['Tirei um 18 no exame', 'pt', null],
	['Emprestei um 20 ao João', 'pt', null],
	['morgen um 8', 'pt', '2026-12-26 08:00'],
	['Tue ich das?', 'de', null],
	['um 8 Glas', 'de', null],
	['Jantar no Beira Mar 20h', 'pt', '2026-12-25 20:00'],
	['Marcha pela Paz 15h', 'pt', '2026-12-25 15:00'],
	['Voo para o Sal 10h45', 'pt', '2026-12-25 10:45'],
	['sa millet, kira yattı mı?', 'tr', null],
	['2 sa sonra evdeyim', 'tr', null],
	['Saat 8 net kapıda olun', 'tr', '2026-12-25 08:00'],
	['Saat 9 dağ yürüyüşü', 'tr', '2026-12-25 09:00'],
	["Bizde 2 hasta 9'da doktora gidiyoruz", 'tr', '2026-12-25 09:00'],
	['Saat 10 can gelecek', 'tr', '2026-12-25 10:00'],
	['Saat 10 Can gelecek', 'tr', '2026-12-25 10:00'],
	['akşam 8 kişiyiz', 'tr', null],
];

// Input, interface language, name, quantity.
const SHOPPING: readonly (readonly [string, Locale, string, string | null])[] = [
	['2 dağ çayı', 'tr', 'dağ çayı', '2'],
	['1 dağ kekiği', 'tr', 'dağ kekiği', '1'],
	['10 dag sera', 'pl', 'sera', '10 dag'],
	['2 can suyu', 'tr', 'can suyu', '2'],
	['2 can tomatoes', 'en', 'tomatoes', '2 can'],
	['2 fette Burger', 'de', 'fette Burger', '2'],
	['2 fette di pane', 'de', 'pane', '2 fette'],
	['2 fette biscottate', 'it', 'fette biscottate', '2'],
	['2 fette pane', 'it', 'pane', '2 fette'],
	['2 Flaschen Van Nahmen Saft', 'de', 'Van Nahmen Saft', '2 Flaschen'],
	['2 Packungen Van Houten Kakao', 'de', 'Van Houten Kakao', '2 Packungen'],
	['2 pakken Van Houten', 'nl', 'Van Houten', '2 pakken'],
	['2 zakken van de bakker', 'nl', 'zakken van de bakker', '2'],
	['2 boxes freezer bags', 'en', 'freezer bags', '2 boxes'],
	['2 boxes freezer bags', 'de', 'freezer bags', '2 boxes'],
	['1 bag pour over coffee', 'en', 'pour over coffee', '1 bag'],
	['1 bag pour over coffee', 'de', 'pour over coffee', '1 bag'],
	['2 bottles Dos Equis', 'en', 'Dos Equis', '2 bottles'],
	['2 bottles Dos Equis', 'de', 'Dos Equis', '2 bottles'],
	['2 jars con queso', 'en', 'con queso', '2 jars'],
	['2 jars con queso', 'de', 'con queso', '2 jars'],
	['2 pot noodles', 'en', 'pot noodles', '2'],
	['2 pot noodles', 'de', 'pot noodles', '2'],
	['1 pot roast', 'en', 'pot roast', '1'],
	['1 pot roast', 'de', 'pot roast', '1'],
	['1 net curtain', 'en', 'net curtain', '1'],
	['1 net curtain', 'de', 'net curtain', '1'],
	['2 tube socks', 'en', 'tube socks', '2'],
	['2 tube socks', 'de', 'tube socks', '2'],
	['2 brick oven pizzas', 'en', 'brick oven pizzas', '2'],
	['2 brick oven pizzas', 'de', 'brick oven pizzas', '2'],
	['1 tray bake', 'en', 'tray bake', '1'],
	['1 tray bake', 'de', 'tray bake', '1'],
	['2 teen magazines', 'en', 'teen magazines', '2'],
	['2 teen magazines', 'de', 'teen magazines', '2'],
	['2 file folders', 'en', 'file folders', '2'],
	['2 file folders', 'de', 'file folders', '2'],
	['1 cassette player', 'en', 'cassette player', '1'],
	['1 cassette player', 'de', 'cassette player', '1'],
	['1 St Ives scrub', 'en', 'St Ives scrub', '1'],
	['1 St Ives scrub', 'de', 'St Ives scrub', '1'],
	['2 St. Louis ribs', 'en', 'St. Louis ribs', '2'],
	['2 St. Louis ribs', 'de', 'St. Louis ribs', '2'],
	['2 chili peppers', 'en', 'chili peppers', '2'],
	['2 chili peppers', 'de', 'chili peppers', '2'],
	['1 pond pump', 'en', 'pond pump', '1'],
	['1 pond pump', 'de', 'pond pump', '1'],
	['2 sacchetti freezer', 'it', 'sacchetti freezer', '2'],
	['2 brick di latte', 'it', 'latte', '2 brick'],
	['1 cassette di mele', 'it', 'mele', '1 cassette'],
	['2 brick latte', 'it', 'latte', '2 brick'],
	['2 pots île flottante', 'fr', 'île flottante', '2 pots'],
	['2 pots île flottante', 'de', 'île flottante', '2 pots'],
	['2 barquettes dos de cabillaud', 'fr', 'dos de cabillaud', '2 barquettes'],
	['2 barquettes dos de cabillaud', 'de', 'dos de cabillaud', '2 barquettes'],
	['1 chili con carne', 'fr', 'chili con carne', '1'],
	['1 chili con carne', 'de', 'chili con carne', '1'],
	['2 St Môret', 'fr', 'St Môret', '2'],
	['2 St Môret', 'de', 'St Môret', '2'],
	['2 St Marcellin', 'fr', 'St Marcellin', '2'],
	['2 St Marcellin', 'de', 'St Marcellin', '2'],
	['1 tubo flessibile', 'it', 'tubo flessibile', '1'],
	['1 tubo flessibile', 'de', 'tubo flessibile', '1'],
	['1 barra led', 'it', 'barra led', '1'],
	['1 barra led', 'de', 'barra led', '1'],
	['1 box doccia', 'it', 'box doccia', '1'],
	['1 box doccia', 'de', 'box doccia', '1'],
	['1 roll on', 'it', 'roll on', '1'],
	['1 roll on', 'de', 'roll on', '1'],
	['1 pc portatile', 'it', 'pc portatile', '1'],
	['1 pc portatile', 'de', 'pc portatile', '1'],
	['2 pacchi de cecco', 'it', 'de cecco', '2 pacchi'],
	['2 pacchi de cecco', 'de', 'de cecco', '2 pacchi'],
	['1 pc tower', 'en', 'tower', '1 pc'],
	['1pc tower', 'de', 'tower', '1pc'],
	['1 St Butter', 'de', 'Butter', '1 St'],
	['2 tubo de pasta', 'de', 'pasta', '2 tubo'],
	['2 postas de salmão', 'de', 'salmão', '2 postas'],
	['Leite 2 un', 'de', 'Leite', '2 un'],
	['1 tubo pasta', 'pt', 'pasta', '1 tubo'],
	['1 barra chocolate', 'pt', 'chocolate', '1 barra'],
	['6 un ovos', 'pt', 'ovos', '6 un'],
	['2 sacos gelo', 'pt', 'gelo', '2 sacos'],
	['1 bolsa de água quente', 'pt', 'bolsa de água quente', '1'],
	['1 bolsa térmica', 'pt', 'bolsa térmica', '1'],
	['2 chili verdes', 'pt', 'chili verdes', '2'],
	['2 chili com carne', 'pt', 'chili com carne', '2'],
	['2 sacos do lixo', 'pt', 'sacos do lixo', '2'],
	['2 bolsas patatas', 'es', 'patatas', '2 bolsas'],
	['2 botes con tapa', 'es', 'botes con tapa', '2'],
	["2 of 3 paprika's", 'nl', "2 of 3 paprika's", null],
	["2 of 3 paprika's", 'de', "2 of 3 paprika's", null],
	['2 pak de ruijter vlokken', 'nl', 'de ruijter vlokken', '2 pak'],
	['2 pak de ruijter vlokken', 'de', 'de ruijter vlokken', '2 pak'],
	['2 chili pepers', 'nl', 'chili pepers', '2'],
	['2 chili pepers', 'de', 'chili pepers', '2'],
	['1 net sinaasappels', 'nl', 'sinaasappels', '1 net'],
	['1 pond gehakt', 'nl', 'gehakt', '1 pond'],
	['2 teen knoflook', 'nl', 'knoflook', '2 teen'],
	['2 chili czerwone', 'pl', 'chili czerwone', '2'],
	['2 chili czerwone', 'de', 'chili czerwone', '2'],
	['2 boş koli', 'tr', 'boş koli', '2'],
	['2 boş koli', 'de', 'boş koli', '2'],
	['3 boş kavanoz', 'tr', 'boş kavanoz', '3'],
	['3 boş kavanoz', 'de', 'boş kavanoz', '3'],
	['2 saç tokası', 'tr', 'saç tokası', '2'],
	['2 saç tokası', 'de', 'saç tokası', '2'],
	['1 saç kremi', 'tr', 'saç kremi', '1'],
	['1 saç kremi', 'de', 'saç kremi', '1'],
	['3 saç boyası', 'tr', 'saç boyası', '3'],
	['3 saç boyası', 'de', 'saç boyası', '3'],
	['6 un kurabiyesi', 'tr', 'un kurabiyesi', '6'],
	['6 un kurabiyesi', 'de', 'un kurabiyesi', '6'],
	['10 posta pulu', 'tr', 'posta pulu', '10'],
	['10 posta pulu', 'de', 'posta pulu', '10'],
	['2 paket et', 'tr', 'et', '2 paket'],
	['2 paket et', 'de', 'et', '2 paket'],
	['1 paket en büyük boy çöp poşeti', 'tr', 'en büyük boy çöp poşeti', '1 paket'],
	['1 paket en büyük boy çöp poşeti', 'de', 'en büyük boy çöp poşeti', '1 paket'],
	['1 kutu Van balı', 'tr', 'Van balı', '1 kutu'],
	['1 kutu Van balı', 'de', 'Van balı', '1 kutu'],
	['2 paket Van otlu peyniri', 'tr', 'Van otlu peyniri', '2 paket'],
	['2 paket Van otlu peyniri', 'de', 'Van otlu peyniri', '2 paket'],
	['3 paket bez', 'tr', 'bez', '3 paket'],
	['3 paket bez', 'de', 'bez', '3 paket'],
	['10 paket bez torba', 'tr', 'bez torba', '10 paket'],
	['10 paket bez torba', 'de', 'bez torba', '10 paket'],
	['Islak bez 2 paket', 'tr', 'Islak bez', '2 paket'],
	['Islak bez 2 paket', 'de', 'Islak bez', '2 paket'],
	['2 file soğan', 'tr', 'soğan', '2 file'],
	['2 bos wortels', 'nl', 'wortels', '2 bos'],
	['2 sac pommes', 'fr', 'pommes', '2 sac'],
	['2 chili di patate', 'it', 'patate', '2 chili'],
	['2 chili di patate', 'de', 'patate', '2 chili'],
	['2 chili patate', 'it', 'patate', '2 chili'],
	['Patate 2 chili', 'it', 'Patate', '2 chili'],
	['1 chili con carne', 'it', 'chili con carne', '1'],
	['1 chili sin carne', 'it', 'chili sin carne', '1'],
	['1 chili sin carne', 'de', 'chili sin carne', '1'],
	['1 brick de leche', 'es', 'leche', '1 brick'],
	['1 brick de lait', 'fr', 'lait', '1 brick'],
	['1 brick of cheese', 'en', 'cheese', '1 brick'],
	['1 net de citrons', 'fr', 'citrons', '1 net'],
	['1 net of lemons', 'en', 'lemons', '1 net'],
	['1 net of onions', 'en', 'onions', '1 net'],
	['1 cassette de fruits', 'fr', 'fruits', '1 cassette'],
	['1 pond of fish food', 'en', 'fish food', '1 pond'],
	// A weak unit needs no connector under an interface that knows it.
	['2 brick leche', 'es', 'leche', '2 brick'],
	['2 barras pan', 'es', 'pan', '2 barras'],
	['2 brick leche', 'de', 'brick leche', '2'],
];

for (const [text, ui, expected, now = 'fri'] of WHEN) {
	test(`parseWhen(${text}) in ${ui}`, () => {
		const found = parseWhen(text, NOW[now], ui);
		assert.equal(found && [found.day, found.time].filter(Boolean).join(' '), expected);
	});
}

for (const [text, ui, name, quantity] of SHOPPING) {
	test(`parseShoppingInput(${text}) in ${ui}`, () => {
		assert.deepEqual(parseShoppingInput(text, ui), { name, quantity });
	});
}

// Receipt, interface languages, total in cents, shop (null: not checked), purchase lines, payer.
const RECEIPTS: readonly (readonly [string, string, number, string | null, number?, string?])[] = [
	['Getränke 24,00 EUR\nBezahlt von: Lydia', 'de', 2400, null, 1, 'Lydia'],
	['Shop\nPaid by Lydia\nBread 3.00\nTOTAL 3.00', 'en de', 300, 'Shop', 2, 'Lydia'],
	['Cena 30,00\nPagado por Lydia', 'es de', 3000, null, 1, 'Lydia'],
	['Pizzeria Roma\nPizza 12,00\nTotaal 12,00\nBetaald door Lydia', 'nl de', 1200, null, 2, 'Lydia'],
	['Shop\nBread 3.00\nPayé avec Lydia 3.00\nTOTAL 3.00', 'fr', 300, 'Shop', 3],
	['Shop\nPin badge 2.00\nThread 2.00', 'en de', 200, 'Shop', 2],
	['Jumbo\nBrood 2,00\nPIN 2,00', 'nl de', 200, 'Jumbo', 1],
	['BAR MANOLO\nMadrid\nCaña 2,50\nTortilla 4,00\nTOTAL 6,50', 'es de', 650, 'BAR MANOLO'],
	['Bar Manolo 23,50\nSupermercado 12,00', 'es de', 2350, null, 2],
	['REWE\nMilch 1,00\nSUMME 1,00\nBAR 20,00', 'de en', 100, 'REWE', 2],
	['REWE\nMilch 1,00\nBAR 20,00 EUR', 'de', 100, 'REWE', 1],
	['REWE\nMilch 1,00\nSUMME 1,00\nBAR GEGEBEN 20,00', 'de en', 100, 'REWE', 2],
	['REWE\nMilch 23,00\nSUMME 23,00\nSUMME BAR 50,00', 'de en', 2300, 'REWE'],
	['Maestro Limpio 3,49\nPan 1,00', 'es de', 349, null, 2],
	['Jumbo\nBrood 2,00\nMAESTRO 20,00', 'nl', 200, 'Jumbo', 1],
	['Resto fianza 150,00\nLuz 40,00', 'es de', 15000, null, 2],
	['Conad\nPane 1,00\nTOTALE 1,00\nResto 5,00', 'it de', 100, 'Conad', 2],
	['Poissonnerie Martin\nBAR 12,90\nMOULES 6,00', 'fr', 1290, 'Poissonnerie Martin', 2],
	['Resto 45,00\nCourses 23,50', 'fr de', 4500, null, 2],
	['RESTO CHEZ PAUL\nSur place\nMenu 12,00', 'fr de', 1200, 'RESTO CHEZ PAUL', 1],
	['BAR CENTRALE\nDOCUMENTO COMMERCIALE\n2 CAFFE 2,40\nTOTALE 2,40', 'it de', 240, 'BAR CENTRALE'],
	['Bar Sport aperitivo 18,00\nPane 2,00', 'it de', 1800, null, 2],
	['OFFICINA ROSSI\nCambio olio 45,00\nFiltro aria 15,00\nTOTALE 60,00', 'it de', 6000, null, 3],
	['Cambio gomme 40,00\nLavaggio auto 12,00', 'it de', 4000, null, 2],
	['Dia\nPan 1,00\nCambio 4,00', 'es', 100, 'Dia', 1],
	[
		'CASH & CARRY ROMA\nDOCUMENTO COMMERCIALE\nLatte 1,20\nTOTALE 1,20',
		'it de',
		120,
		'CASH & CARRY ROMA',
	],
	['Maestro di sci 50,00\nSkipass 40,00', 'it de', 5000, null, 2],
	['Slijterij Jansen\nVat Heineken 20L 65,00\nBekers 5,00', 'nl de', 6500, 'Slijterij Jansen', 2],
	['Slijterij\nVat bier 65,00', 'nl de', 6500, 'Slijterij', 1],
	['Shop\nBread 10.00\nVAT 21% 1.74', 'en nl', 1000, 'Shop', 1],
	['Shop\nBread 10.00\nVAT: 1.74', 'en pl', 1000, 'Shop', 1],
	['Shop\nBread 10.00\nVAT A 1.74 EUR', 'en pl', 1000, 'Shop', 1],
	['Shop\nBread 10.00\n21% VAT 11.74', 'en pl', 1000, 'Shop', 1],
	['REWE\nMilch 10,00\nUSt 19% 11,90', 'de tr', 1000, 'REWE', 1],
	['REWE\nMilch 10,00\nUSt. 11,90', 'de tr', 1000, 'REWE', 1],
	[
		'BAR MLECZNY PRASOWY\nWarszawa\nPierogi 18,00\nKompot 5,00\nSUMA PLN 23,00',
		'pl de',
		2300,
		'BAR MLECZNY PRASOWY',
	],
	['Rossmann\nBalsam do ust -20% 9,99\nSzampon 15,00', 'pl de', 1500, 'Rossmann', 2],
	[
		'Bar O Pescador\nLargo da Igreja\nCafé 1,40\nSandes 3,50\nTotal 4,90',
		'pt',
		490,
		'Bar O Pescador',
	],
	['MAĞAZA\nÜST PİJAMA 199,99\nÇORAP 49,99', 'tr de', 19999, 'MAĞAZA', 2],
	['MAĞAZA\nÜST GİYİM 299,90', 'tr de', 29990, 'MAĞAZA', 1],
	['Brood 12,00\nMelk 2,00\nBar bezahlt 20,00', 'de nl', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nBar bezahlt 20,00', 'de nl', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nBAR-Zahlung 20,00', 'de nl', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nBAR-Zahlung 20,00', 'de nl', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nBar erhalten 20,00', 'de nl', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nBar erhalten 20,00', 'de nl', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nBar zurück 20,00', 'de nl', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nBar zurück 20,00', 'de nl', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nBar Euro 20,00', 'de nl', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nBar Euro 20,00', 'de nl', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nBar Kasse 20,00', 'de nl', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nBar Kasse 20,00', 'de nl', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nBar/EC 20,00', 'de nl', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nBar/EC 20,00', 'de nl', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nPIN betaling 20,00', 'nl de', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nPIN betaling 20,00', 'nl de', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nPin contactloos 20,00', 'nl de', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nPin contactloos 20,00', 'nl de', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nPIN bedrag EUR 20,00', 'nl de', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nPIN bedrag EUR 20,00', 'nl de', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nPIN Maestro 20,00', 'nl de', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nPIN Maestro 20,00', 'nl de', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nPIN Debit 20,00', 'nl de', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nPIN Debit 20,00', 'nl de', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nMaestro contactloos 20,00', 'nl de', 1200, null, 2],
	['Brood 12,00\nMelk 2,00\nTotal 14,00\nMaestro contactloos 20,00', 'nl de', 1400, null, 3],
	['Bread 12.00\nMilk 2.00\nVAT total 1.74', 'en de', 1200, null, 2],
	['Bread 12.00\nMilk 2.00\nVAT incl. 1.74', 'en de', 1200, null, 2],
	['Bread 12.00\nMilk 2.00\nVAT included 1.74', 'en de', 1200, null, 2],
	['Bread 12.00\nMilk 2.00\nVAT summary 1.74', 'en de', 1200, null, 2],
	['Bread 12.00\nMilk 2.00\nVAT rate 1.74', 'en de', 1200, null, 2],
	['Bread 12.00\nMilk 2.00\nVAT standard rate 1.74', 'en de', 1200, null, 2],
	['Bread 12.00\nMilk 2.00\nVat @ Standard 1.74', 'en de', 1200, null, 2],
	['Pane 12,00\nLatte 2,00\nResto contanti 4,00', 'it de', 1200, null, 2],
	['Pane 12,00\nLatte 2,00\nResto contante 4,00', 'it de', 1200, null, 2],
	// A total that names how it was paid yields to a plain one.
	['Brood 12,00\nMelk 2,00\nTotaal 14,00\nTotaal PIN 50,00', 'nl de', 1400, null, 3],
	['Bread 12.00\nMilk 2.00\nTotal 14.00\nTotal Visa 50.00', 'en de', 1400, null, 3],
	['Brood 12,00\nMelk 2,00\nTotaal PIN 14,00', 'nl de', 1400, null, 3],
	// It yields only to a bare total, not to a count, net, tip, deposit or savings line.
	['Pan 10,00\nLeche 2,00\nTotal artículos 2,00\nTotal tarjeta 12,00', 'es de', 1200, null],
	['Brot 10,00\nMilch 2,00\nSumme Netto 10,00\nSumme EC 12,00', 'de en', 1200, null],
	['Brot 10,00\nMilch 2,00\nSumme Pfand 2,00\nSumme Karte 12,00', 'de en', 1200, null],
	['Bread 10.00\nMilk 2.00\nTotal Tip 2.00\nTotal Visa 12.00', 'en de', 1200, null],
	['Bread 28.00\nMilk 4.00\nTOTAL SAVINGS 2.00\nTotal VISA 30.00', 'en de', 3000, null],
	// "Cambio de aceite" is an oil change, not the change given back.
	['Taller\nCambio de aceite 40,00\nCambio bombillas 4,00', 'es de', 4000, null, 2],
];

for (const [text, uis, cents, shop, count, payer] of RECEIPTS) {
	for (const ui of uis.split(' ') as Locale[]) {
		test(`parseReceipt(${JSON.stringify(text)}) in ${ui}`, () => {
			const found = parseReceipt(text, NOW.fri, ui, flatCurrency(text));
			assert.equal(found.amountCents, cents);
			if (shop) assert.equal(found.merchant, shop);
			if (count) assert.equal(found.lines.length, count);
			if (payer) assert.equal(found.lines.at(-1)?.paidByName, payer);
		});
	}
}

// Payment, change and tax labels, by interface languages: the line is no purchase.
const LABELS: Readonly<Record<string, readonly string[]>> = {
	'nl de': [
		'PIN transactie',
		'PIN-transactie',
		'PINTRANSACTIE',
		'PIN-betaling',
		'BEDRAG PIN',
		'PIN VPAY',
		'PIN V PAY',
		'PIN Mastercard',
		'PIN akkoord',
		'Pin chip',
	],
	'en de': ['VAT inc', 'VAT Analysis', 'VAT charged', 'V.A.T.'],
	it: ['Resto in contanti', 'Resto contanti'],
	es: ['Cambio devuelto', 'Cambio entregado', 'Su cambio', 'Cambio en efectivo'],
	// Words that collide abroad count in full at home.
	nl: ['PIN bon', 'PIN Kaart', 'Maestro Card', 'MAESTRO EMV'],
	de: ['Bar gezahlt', 'BAR Zahlung', 'Bar entrichtet', 'Bar beglichen', 'USt Betrag'],
};

for (const [uis, labels] of Object.entries(LABELS)) {
	for (const ui of uis.split(' ') as Locale[]) {
		for (const label of labels) {
			test(`parseReceipt ignores ${label} in ${ui}`, () => {
				const found = parseReceipt(`Brood 12,00\nMelk 2,00\n${label} 20,00`, NOW.fri, ui, 'EUR');
				assert.equal(found.amountCents, 1200);
				assert.equal(found.lines.length, 2);
			});
		}
	}
}

// Input, interface language, prefilled amount.
const AMOUNTS: readonly (readonly [string, Locale, string])[] = [
	['KİRA 500 TÜRK LİRASI', 'tr', '500'],
	['KİRA 500 TÜRK LİRASI', 'de', '500'],
	['50 LİRALIK deterjan', 'tr', '50'],
];

for (const [text, ui, amount] of AMOUNTS) {
	test(`buildAnnouncementPrefill(${text}) in ${ui}`, () => {
		assert.equal(buildAnnouncementPrefill(text, flatCurrency(text), ui).amountStr, amount);
	});
}

// Photos. Each entry is `input @ui function=photo`, several to a line, separated by ` ; `: the text
// that hit a word of another language, then the reading the word was added for. The functions are
// c(hore), g(rocery), e(xpense), (e)v(ent) and p(ost); "-" is no photo.
const PHOTOS = `
Bin ich dran mit Putzen? @de c=spray v=spray ; Take out the bins @en c=trashbag ; bin @en c=trashbag ; Bin day @en c=trashbag ; Empty the bin @de c=trashbag ; Put the bin out @en c=trashbag
Recycling bin @en c=yellowbin ; Hallo sagen bei den Nachbarn @de c=gloves v=- ; Sweep the hall @en c=broom ; Hallway @en c=broom ; Halls @de c=broom ; Halloween Deko @de c=gloves v=-
Fahrt nach Halle @de c=gloves v=- ; Turnhalle Miete @de c=gloves ; Marshall Lautsprecher kaufen @de c=gloves v=- ; Doktorarbeit drucken @de e=receipt v=- ; Doktor @tr e=plaster v=stethoscope
doktora gidiyoruz @de v=stethoscope ; Doktor parası @tr e=plaster ; Paket schicken @de c=gloves g=- ; Chicken @en g=chicken ; chickens @de g=chicken
Wer plant die Party? @de c=gloves e=disco v=disco ; Water the plant @en c=wateringcan ; plants @de c=wateringcan e=plant ; plant @en c=wateringcan e=plant ; a new plant @en e=plant
een plant @nl e=plant ; nieuwe plant @de e=plant ; Putzen geplant @de c=spray ; Anna aus Washington kommt @de v=- c=gloves ; wash bedding @en c=laundry ; washing @de c=laundry
Gift gegen Ratten @de e=receipt v=- ; gift @en e=gift v=gift ; birthday gift @de e=gift ; Cop Kostüm Karneval @de c=gloves v=- ; çöp @tr c=trashbag ; Çöpü at @de c=trashbag
çöp kutusu @de c=trashbag ; Çöpleri çıkar @tr c=trashbag ; mutfak çöpü @de c=trashbag ; Geld an Gary @de e=receipt v=- c=gloves ; gary @pl c=dishes ; umyć gary @de c=dishes
Pozmywać gary @en c=dishes ; Training Beitrag @de e=receipt v=- ; train @en e=suitcase ; train tickets @de e=suitcase ; trains @de e=suitcase ; Zusammen trainieren @de v=- e=receipt
Trainer bezahlen @de e=receipt ; Wer trainiert mit? @de v=- ; Praxis @de e=receipt v=- ; bij de praxis @nl e=drill ; bij praxis @de e=drill ; Noten @de e=receipt v=- ; zakje noten @nl g=nuts
notenmix @de g=nuts ; Dustere Keller aufräumen @de c=broom v=broom ; dusting @en c=cloth ; dust the shelves @de c=cloth ; dusty @en c=cloth ; Ich leite das Treffen @de c=gloves g=- e=receipt
leite @pt g=milk ; Comprar leite @de g=milk ; 2 leite @de g=milk ; Kira Geburtstag @de e=gift ; kira @tr e=keys ; Ocak kira ödemesi @de e=keys ; kirası @de e=keys ; ev kira @tr e=keys
kira parası @de e=keys ; Geld von Mel @de e=receipt c=gloves v=- ; mel @pt g=honey ; frasco de mel @de g=honey ; mel de abelha @de g=honey ; Ranger-Tour im Nationalpark @de v=- c=gloves
Ranger @fr c=sofa ; ranger la chambre @de c=sofa ; Friseursalon Termin @de v=- c=gloves ; salón @es c=sofa ; salon @fr c=sofa ; salon @pl c=sofa ; ordenar el salón @de c=sofa
sprzątanie salonu @de c=spray ; Friseur Salon @de v=- c=gloves ; Hot Dog Brötchen @de g=bread c=bread e=bread ; Walk the dog @en c=dog ; dog food @de g=dog e=dog
Snowboard Verleih @de c=gloves v=- ; shovel snow @en c=shovel ; snow @de c=shovel ; Björn Borg Unterwäsche @de e=receipt v=laundry ; borg @nl e=keys ; de borg terug @de e=keys
Ironman Startgebühr @de c=gloves v=- ; iron @en c=iron ; ironing @de c=iron ; Ironie Abend @de c=gloves ; Power Riegel kaufen @de e=receipt v=- ; power @en e=bulb ; power bill @de e=bulb
Hausordnung beachten @de e=receipt v=- ; beach @en e=swimring ; beach day @de e=swimring ; Throw out bad food @en c=gloves ; Bad putzen @en c=spray ; Bad @de c=spray ; das Bad @en c=spray
Putzen Bad @de c=spray ; Fenster im Bad @de c=spray ; Throw out bad food @de c=gloves ; Bad weather umbrella @en e=receipt v=- ; Bad @de e=duck ; neues fürs Bad @de e=duck
Bad weather umbrella @de e=receipt v=- ; Present for brother @en c=gloves g=- e=receipt v=- ; Brot @de g=bread ; Vollkornbrot @en g=bread ; brothers @en g=- ; brother-in-law @de g=-
Snacks especially for Sam @en c=gloves e=receipt v=- ; especias @es g=salt ; especia @de g=salt ; Call the cop @en c=gloves v=- ; Cope with mess @en c=gloves v=-
Cope with mess @de c=gloves v=- ; Pay hundred back @en c=gloves g=- e=receipt v=- ; Hund füttern @en c=dog ; Hundefutter @en g=dog e=dog ; hundreds @de c=gloves ; Call Gary @en c=gloves
Gary owes @en e=receipt v=- ; garnek @pl e=pan ; garnki @de e=pan ; Raffle prize @en e=receipt v=- ; priz @tr e=powerstrip ; yeni prizler @de e=powerstrip ; Raffle prizes @de e=receipt v=-
Extended guarantee @en e=receipt g=- ; Tee @en g=tea ; Pfefferminztee @en g=tea ; Kräutertee @de g=tea ; Kamillentee @de g=tea ; Schwarztee @de g=tea ; Früchtetee @de g=tea
Grüntee @de g=tea ; Rooibostee @de g=tea ; Salbeitee @de g=tea ; Hustentee @de g=tea ; Fencheltee @de g=tea ; Residents committee fee @en e=receipt g=- ; New settee @en g=- e=receipt
Cave tour @en c=gloves v=- ; cave @pt c=broom ; limpar a cave @de c=broom ; arrumar a cave @en c=broom ; New pan @en e=receipt g=- c=gloves ; pan @es g=bread ; pan integral @es g=bread
Frying pan @de e=receipt g=- ; Mel owes for pizza @en e=pizza c=pizza ; Call Mel @en e=receipt c=gloves ; Meeting regarding rent @en c=gloves ; regar @es c=wateringcan
regar las plantas @de c=wateringcan ; Regards @de c=gloves ; Regardless @en c=gloves ; Hack night @en c=gloves g=- e=receipt v=- ; Hackfleisch @en g=meat ; Hack @de g=meat
500g Hack @en g=meat ; Account got hacked @en g=- e=receipt ; Muslim feast @en e=receipt v=- g=- ; Müsli @en g=muesli ; Muslimischung @de g=muesli ; Essential supplies @en e=receipt v=-
Essen @en e=bowl ; Auto renewal @en e=receipt v=- ; Auto @de e=car ; auto @nl e=car ; Auto Versicherung @en e=car ; Biology homework @en c=gloves ; Biomüll @en c=greenbin
Bio rausbringen @de c=greenbin ; Biology textbook @en e=receipt v=- ; Biomarkt @en e=netbag ; Sal owes @en e=receipt c=gloves v=- ; sal @es g=salt ; sal @pt g=salt
Call Sal @de e=receipt c=gloves ; Kira birthday @en e=gift ; Vaccine dose @en e=receipt v=- g=- ; Dose Mais @en g=corn ; eine Dose @de g=can ; 2 Dosen @en g=can ; Limo hire @en e=receipt v=-
Limo @en g=can ; Zitronenlimo @de g=lemon ; Limonade @de g=can ; Vanilla essence @en e=receipt v=- ; essence @fr e=fuel ; l'essence @de e=fuel ; plein d'essence @en e=fuel
Cha cha class @en v=- e=receipt c=gloves ; chá @pt g=tea ; chá verde @de g=tea ; Walking cane @en c=gloves g=- e=receipt v=- ; cane @it c=dog ; il cane @de c=dog ; i cani @en c=dog
Hair salon @en c=gloves v=- ; Salon appointment @en c=gloves v=- ; Kat owes @en c=gloves g=- e=receipt v=- ; kat @nl c=cat g=cat e=cat ; de kat voeren @de c=cat ; onze kat @en c=cat e=cat
katten @de c=cat ; kattenvoer @en g=cat ; Kit Kat @en c=gloves g=- e=receipt ; Caution tape @en e=receipt v=- ; caution @fr e=keys ; la caution @de e=keys ; caution appartement @de e=keys
caution 500 @en e=keys ; Bin bags are empty @en p=trashbag ; ich bin da @de p=- ; Bin gleich da @de p=- ; Bin bags are empty @de p=trashbag ; Salsa @es g=- ; salsa @pt g=basil
ramo de salsa @de g=basil ; 2 salsa @es g=- ; 2 salsa @pt g=basil ; Recoger la carta certificada @es c=mailbox ; carta @it c=bluebin ; buttare la carta @de c=bluebin
Enviar la carta @es c=mailbox ; Viaje a Cabo de Gata @es v=suitcase e=suitcase ; cabo @pt e=powerstrip ; cabos @de e=powerstrip ; novo cabo HDMI @en e=powerstrip
Resto de la compra @es e=tote v=tote ; resto @fr e=bowl ; Pide cita al médico @es c=gloves ; pide @tr g=bread ; kıymalı pide @de g=bread ; Limpiar la planta de arriba @es c=spray
Fregar la planta baja @es c=gloves ; Carro de la compra @es e=tote v=tote ; carro @pt e=car ; carro novo @de e=car ; Depósito de gasolina @es e=fuel v=fuel ; deposit @en e=keys
depósito da casa @de e=receipt ; Llenar el depósito @es e=fuel ; Preparativos de la fiesta @es e=disco v=disco ; Reparatur @en e=wrench ; Fahrradreparatur @de e=wrench
Moviendo muebles @es e=sofa v=sofa ; movie night @en e=popcorn ; movies @de e=popcorn ; Disfraz de Halloween @es v=- ; Altavoz Marshall @es v=- ; Coca de San Juan @es g=- e=receipt
coca @fr g=can ; coca @it g=can ; Arreglar el timbre @es e=receipt v=- ; timbre @fr e=box ; timbres @de e=box ; des timbres @en e=box ; un timbre @de e=box
Cambiar la contraseña del wifi @es c=gloves ; Rasen mähen @en c=leaves ; Kunstrasen @de c=leaves ; Burro de ropa @es e=receipt g=- ; burro @it g=butter ; comprare il burro @de g=butter
Disfraz de burro @es g=- ; Cartucho de tinta @es e=printer v=printer ; tinta @pt e=paint ; tintas @de e=paint ; Tinta para la impresora @es e=printer ; Film transparente @es e=receipt v=-
Film @de e=popcorn ; film @en e=popcorn ; film @it e=popcorn ; film @nl e=popcorn ; Papel film @es e=receipt v=- ; Manga pastelera @es g=- e=receipt ; manga @pt g=mango ; mangas @de g=mango
Cómic manga @es g=- e=receipt ; Camiseta de manga corta @es g=- e=receipt ; Consulta con el casero @es v=keys ; consulta @pt v=stethoscope ; consulta no dentista @de v=toothbrush
Batería de cocina @es g=- ; bateria @pl g=battery ; 2 baterie @de g=battery ; Los treinta de Laura @es v=- e=receipt ; trein @nl e=suitcase ; met de trein @de e=suitcase
treinkaartje @en e=suitcase ; Appeler le proprio @fr c=gloves ; Forfait appels @fr g=- c=gloves ; appel @nl g=apple ; appels @de g=apple ; 6 appeltjes @de g=apple ; handappel @nl g=apple
Appel au syndic @fr g=- c=gloves ; Vaccin rappel @fr g=- c=gloves ; Plombier appelé @fr g=- c=gloves ; La fenêtre est restée ouverte @fr g=- ; Table achetée @fr g=-
Chambre d'amie invitée @fr g=- ; Montée d'escalier @fr g=- ; Demande rejetée @fr g=- ; Regarder le compteur @fr c=gloves ; Laver le plancher @fr c=gloves ; planchar @es c=iron
plancha la ropa @de c=laundry ; Planche à découper @fr c=gloves ; tabla de planchar @de c=iron ; plancha @es c=iron ; Prélèvement automatique @fr e=receipt ; tomates @es g=tomatoes
Tomaten @en g=tomatoes ; tomato @de g=tomatoes ; automate @fr g=- ; cherrytomaten @nl g=tomatoes ; Kirschtomaten @en g=tomatoes ; Halloween @fr v=- ; Courses au magasin biologique @fr c=tote
Bio @de c=greenbin ; Huile essentielle de lavande @fr e=oil ; Location limousine @fr e=receipt ; limo @de g=can ; Limonade @en e=lemon ; Dose de levure @fr g=-
Une tonne de linge @fr c=laundry ; Tonne rausstellen @en c=trashbag ; die Tonnen @de c=trashbag ; Tickets resto @fr e=receipt ; Zugticket @en e=suitcase ; tickets @en e=suitcase
Ticket @de e=suitcase ; Ticket de caisse @fr e=receipt ; Couches bébé @fr e=receipt ; couch @en e=sofa ; neue Couch @de e=sofa ; Couchtisch @de c=cloth ; Sac de coucher @fr e=receipt
Cours d'accouchement @fr e=receipt ; Tarte aux pommes @fr g=apple ; 2 Pommes @de g=fries ; Pommes @fr e=apple ; Pommes @de e=fries ; Pommes frites @fr e=fries ; Pommes rot weiß @de e=fries
Aider le père de Julie @fr c=gloves ; pere @it g=pear ; pera @de g=pear ; 1 kg di pere @de g=pear ; le pere @en g=pear ; Je te dois 10 balles @fr e=receipt ; te @es g=tea ; 2 té @es g=tea
té verde @de g=tea ; Crêpes minces @fr g=- ; mince @en g=meat ; minced beef @de g=meat ; Bal de promo @fr v=- ; bal @tr g=honey ; 1 kavanoz bal @de g=honey ; süzme bal @en g=honey
Vis et chevilles @fr g=- ; vis @nl g=fish ; verse vis @de g=fish ; Des vis @fr g=- ; Pistolet à colle @fr g=- ; pistolets @nl g=bread ; pistolet @nl g=bread
Réparer les portes @fr e=receipt ; portes @pt e=box ; portes de envio @de e=box ; Poignées de portes @fr e=receipt ; Séance psy @fr v=- ; Cotisation club de tennis @fr e=receipt
Club @de e=disco ; club @en e=disco ; Carnet de santé @fr c=gloves ; carne @es g=meat ; Peindre le pan de mur @fr e=receipt ; Super week-end entre colocs @fr e=receipt
supermarket @en e=tote ; supermercado @es e=tote ; al super @es e=tote ; super @de e=tote ; super @en e=tote ; super @es e=tote ; Plein de Super 98 @fr e=receipt
Les courses car c'est mon tour @fr e=tote ; car @en e=car ; car wash @de e=car ; Forfait remontées mécaniques @fr e=receipt ; remont @pl e=wrench ; remontu łazienki @de e=wrench
Nous irons à la déchetterie @fr c=gloves ; Te lo ricordo @it c=gloves ; Per te: la spesa @it g=- ; Il mio proprio turno @it v=- ; au proprio @fr v=keys ; le proprio @de v=keys
proprio @fr v=keys ; Le mie cose @it g=- c=gloves e=receipt ; mie @nl g=pasta ; bami mie @de g=pasta ; Resto a casa @it v=- ; Gita al porto @it e=receipt ; Porto @de e=box
Briefporto @en e=box ; Rapporto spese @it e=receipt ; Non sopporto il disordine @it e=receipt ; Riporto le bottiglie al super @it e=tote ; Porto giù la spazzatura @it v=trashbag
Dividere in parti uguali @it e=receipt ; parti @tr e=disco ; ev partisi @de e=disco ; Siamo soli stasera @it v=- ; sól @pl g=salt ; paczka soli @de g=salt ; Super serata @it v=-
Preparato la cena @it e=bowl ; Regalo per Gary @it c=gloves ; È nata Sofia @it v=- ; nata @es g=milk ; nata montada @de g=milk ; 2 nata @es g=milk ; Fegato di vitello @it v=- c=gloves
fegen @en c=broom ; Feg den Flur @de c=broom ; Visite mediche @it v=stethoscope ; visit @en v=suitcase ; Decorazioni di Halloween @it c=gloves ; Cassa Marshall @it c=gloves
Leggere attentamente il contratto @it v=- ; tentamen @nl v=books ; Pregare @it c=gloves ; Fregare le piastrelle @it c=gloves ; Seconda dose di vaccino @it v=-
Birra bionda @it e=beer c=beer ; Tinta bionda @it c=gloves ; Ricambio grilletto @it e=receipt ; Grillen @en e=sausages ; grill @en e=sausages ; grilling @de e=sausages ; Hot dog @it g=-
Essendo il mio turno @it v=- ; Olio essenziale @it e=oil v=oil ; Comprare i post-it @it c=tote ; Post holen @en c=mailbox ; post @en e=box ; Pulizia post festa @it c=spray
Comprare un calibro @it e=tote ; libro @es e=books ; libros @de e=books ; Tappare i buchi @it e=receipt ; Buch @de e=books ; Bücher @en e=books ; Noleggio limousine @it e=receipt
Lavare i capi di seta @it c=gloves ; setas @es g=mushroom ; seta @es g=mushroom ; Cibo per la tartaruga @it e=receipt ; tarta @es e=cake ; Nog te betalen @nl e=receipt ; Te doen @nl c=gloves
Nog te betalen @de e=receipt ; Dus even opruimen @nl c=sofa ; duş @tr c=duck ; duşu temizle @de c=duck ; duşakabin @de c=duck ; küvet @de c=duck ; Hallo zeggen nieuwe buren @nl c=gloves
Halloween versiering @nl c=gloves ; Wanneer opruimen @nl c=sofa ; Wanne @de c=duck ; Badewanne @en c=duck ; Reis naar Parijs @nl e=suitcase ; Reis @de g=rice e=rice
Bal voor de kinderen @nl e=receipt ; Spul opruimen @nl c=sofa ; Spülen @en c=dishes ; Geschirr spül @de c=dishes ; Papieren regelen @nl c=gloves ; Papier @de c=bluebin
Altpapier @en c=bluebin ; Papierwerk doen @nl c=gloves ; Wat een bende @nl c=gloves ; bende @it g=plaster ; bende elastiche @de g=plaster ; Verboden spullen weghalen @nl c=gloves
Boden wischen @en c=mop ; Fußboden @de c=mop ; Aangeboden spullen ophalen @nl c=gloves ; Bioscoop kaartjes regelen @nl c=gloves ; Biologische boodschappen halen @nl c=tote
Goedkoper abonnement @nl e=receipt ; koper @pl g=basil ; koperek @de g=basil ; Verkoper betalen @nl e=receipt ; Storten op de rekening @nl e=receipt ; Torte @en e=cake ; Torten @de e=cake
Vet leuke avond @nl e=receipt v=- ; vet @en e=stethoscope ; vet bill @de e=stethoscope ; the vet @de e=stethoscope ; Vet voor de fiets @nl e=bike ; Training betalen @nl e=receipt
Trainer betalen @nl e=receipt ; Pil halen @nl g=- ; pil @tr g=battery ; 4 pil @de g=battery ; kalem pil @de g=battery ; Nieuwe pan @nl e=pan ; Automatisch incasso @nl e=receipt
Giftig afval @nl e=receipt ; gifts @en e=gift ; Limonade @nl g=can ; limon @tr g=lemon ; limón @es g=lemon ; limones @de g=lemon ; limonlar @de g=lemon ; Massage rug @nl e=receipt
rug @en e=mat ; new rug @de e=mat ; Gesprek over de betrekking @nl v=- ; trekking @it v=backpack ; Wasrek inklappen @nl c=gloves ; Lappen @en g=cloth ; Putzlappen @de g=cloth
Pan hydraulik @pl c=gloves g=- ; Pan Marek @pl c=gloves g=- ; Wyrzucić te śmieci @pl g=- e=receipt ; Te rachunki @pl g=- e=receipt ; Za te bilety @pl c=gloves
Kocham pizzę @pl c=pizza v=pizza ; Kochen @en c=pan ; Koch heute @de c=pan ; kochst du @de c=pan ; Kochanie kup mleko @pl c=milk ; Kochamy porządek @pl c=sofa v=sofa
Sklep tuż obok @pl c=gloves g=- e=receipt v=- ; tuz @tr g=salt ; 1 kg tuz @tr e=salt ; Paczka tuż po świętach @pl g=- ; Powiesić panno @pl c=gloves ; panno @it g=cloth
Kupić panno na ścianę @pl e=receipt ; Zrzutka panna młoda @pl c=gloves e=receipt ; panna @it g=milk ; panna da cucina @de g=milk ; Wieczór panieński, panna młoda @pl v=- e=receipt
Bierz klucze @pl c=gloves ; Bier @en g=beer ; bier @nl g=beer ; Bierzemy kredyt na lodówkę @pl g=- ; Kto bierze śmieci @pl e=receipt ; Bierzcie pizzę @pl c=pizza g=pizza
Oddać kasę @pl c=gloves g=- e=receipt ; Käse @en g=cheese ; Frischkäse @en g=cheese ; kase @de g=cheese ; Käsekuchen @en e=cake ; Oddać kasę za prąd @pl c=gloves g=- e=bulb
Biorę pranie @pl c=laundry e=receipt ; Bio @en c=greenbin ; Bioabfall @de c=greenbin ; Biorą śmieci w piątek @pl c=trashbag ; Biorą gabaryty @pl e=receipt
Naostrzyć nóż @pl c=gloves g=- e=receipt ; noz @pt g=nuts ; nozes @de g=nuts ; 1 kg de nozes @en g=nuts ; Seans wywoływania ducha @pl c=gloves v=- e=receipt ; ducha @es c=duck e=duck
limpiar la ducha @de c=duck ; Pistolet do silikonu @pl c=gloves g=- e=receipt ; Pistolet na klej @pl g=- ; Cena biletu @pl e=suitcase v=suitcase ; cena @es e=bowl ; cena @it e=bowl
la cena @de e=bowl ; cena con amigos @de e=bowl ; Sprawdzić cena @pl e=receipt v=- ; Cena biletów @pl e=suitcase ; Toast za Anię @pl c=gloves g=- e=receipt ; toast @de g=bread
toast @en g=bread ; Toast kaufen @de g=bread ; Toast noworoczny @pl c=gloves g=- e=receipt ; Szampan na toast @pl g=- e=receipt ; Klej super glue @pl e=receipt v=-
Super słuchawki @pl e=receipt v=- ; Kupić sok @pl e=juice ; şok market @de e=tote ; ŞOK'tan @tr e=tote ; Sok pomarańczowy @pl e=juice v=juice ; Wymiana koła @pl c=gloves g=- e=receipt v=-
kola @tr g=can ; 2 şişe kola @tr g=can ; Posprzątać kąt @pl c=spray g=- e=receipt v=spray ; Kąt padania @pl g=- ; Wyjść na papierosa @pl c=gloves v=- ; Zapłacić za papierosy @pl c=gloves v=-
Dekoracje na Halloween @pl c=gloves v=- ; Głośnik Marshall @pl c=gloves v=- ; Wyjazd na snowboard @pl c=gloves v=- ; Não te esqueças da reunião @pt c=gloves e=receipt
Importas-te de limpar @pt g=- e=receipt ; Dar-te a chave @pt c=gloves ; Mais fruta @pt c=gloves g=- e=receipt v=- ; Mais @de g=corn ; 2 Mais @de g=corn ; mais @it g=corn ; maïs @nl g=corn
Dose Mais @de g=corn ; maiskolf @nl g=corn ; Pagar mais tarde @pt e=receipt ; Mais sacos @pt g=- ; Mais guardanapos @pt g=- ; Ei pessoal @pt c=gloves g=- e=receipt v=- ; Ei @de g=eggs
1 Ei @en g=eggs ; 6 Eier @en g=eggs ; ein Ei @de g=eggs ; Ei malta, o condomínio @pt c=gloves ; Jantar no próprio dia @pt v=bowl ; Algo especial @pt c=gloves g=- e=receipt v=-
Consulta de especialista @pt c=gloves e=receipt ; Cervejas especiais @pt g=beer ; Resto das obras @pt e=receipt ; Entrada livre @pt v=- e=receipt ; livre @fr e=books ; un livre @de e=books
des livres @en e=books ; 2 livres @en e=books ; Quarto livre @pt e=receipt v=- ; Dia livre @pt e=receipt v=- ; Entregar o IRS @pt c=gloves ; Carregar o passe @pt c=gloves
Descarregar a máquina @pt c=gloves ; Lavar os carros @pt c=gloves ; arroser @fr c=wateringcan ; arrosage @de c=wateringcan ; Comprar cigarros @pt c=tote
Passeio na floresta @pt c=gloves e=receipt ; flores @es g=flowers e=flowers ; Mensalidade do treino @pt e=receipt ; trein @nl e=suitcase ; treinreis @de e=suitcase ; Super Bock @pt e=beer
Super-Homem @pt e=receipt v=- ; Vinho do Porto @pt e=wine v=wine ; Importo @pt e=receipt ; Comando dos portões @pt e=receipt ; Proposta aceite @pt c=gloves g=- e=receipt v=-
aceite @es g=oil ; aceite de oliva @de g=oil ; 1 l de aceite @es g=oil ; comprar aceite @de g=oil ; Carta de condução @pt c=gloves v=- ; Carta registada @pt c=gloves v=-
Enviar carta ao senhorio @pt c=mailbox v=keys ; Aquela cena da porta @pt e=receipt v=- ; Lavar o prato @pt c=gloves ; il prato @it c=leaves ; Comprar medicação @pt g=-
cacao @nl g=chocolate ; cacaopoeder @de g=chocolate ; Explicação de matemática @pt c=gloves e=receipt v=- ; Pões a mesa @pt c=cloth e=receipt v=cloth ; de poes @nl c=cat
poes @nl c=cat e=cat ; poezen @de c=cat ; Tu pões o lixo @pt c=trashbag ; Parti o vidro @pt e=receipt v=- ; Vacina 2ª dose @pt c=gloves g=- e=receipt v=- ; Meia dose @pt g=-
Comprar cola @pt g=- ; cola @de g=can ; cola @en g=can ; cola @es g=can ; coca-cola @pt g=can ; Coca Cola @de g=can ; Comprar bolos @pt e=tote ; bolera @es e=bowling
jugar a los bolos @de e=bowling ; bowling @es e=bowling ; Chávenas novas @pt c=gloves g=- e=receipt v=- ; avena @es g=muesli ; Comida da tartaruga @pt e=bowl v=bowl
Compras essenciais @pt e=tote ; Bolo de Reis @pt g=- c=gloves ; Reis @en g=rice ; Dia de Reis @pt g=- c=gloves ; Joga o Benfica @pt v=- ; joga @pl v=mat ; na jogę @de v=mat
zajęcia jogi @de v=mat ; Coluna Marshall @pt c=gloves v=- ; Halloween @pt c=gloves v=- ; Depósito de gasolina @pt e=fuel ; Pasta de documentos @pt e=receipt c=gloves g=-
Pasta @de g=pasta e=pasta ; pasta @en g=pasta ; pasta @it g=pasta ; Ir à Junta de Freguesia @pt v=- ; junta de piso @es v=coffee ; Saco de cimento @pt c=gloves v=- ; çimen @tr c=leaves
çimenleri biç @de c=leaves ; Partilhas com o herdeiro @pt c=gloves v=- ; Herd reinigen @en c=brush ; Herdplatte @de c=brush ; 3. kat merdivenleri süpür @tr c=broom g=- e=receipt v=broom
Kat temizliği @tr c=spray g=- ; Kat aidatı @tr c=gloves g=- e=keys ; Kat temizliği @de c=spray ; kötü koku @tr c=gloves g=- e=receipt v=- ; kot @pl c=cat g=cat e=cat
nakarmić kota @de c=cat ; kötü peynirleri at @tr c=cheese g=cheese ; ekmek bende @tr c=bread g=bread e=bread ; market bende @tr c=gloves g=- ; bende kalan para @tr c=gloves e=receipt
bin lira borç @tr c=gloves v=- ; bin liralık depozito @tr c=crate v=keys ; parti için hazır ol @tr g=- c=gloves ; Öl @de g=oil ; 1 l Öl @en g=oil ; Olivenöl @en g=oil
Ali süt aldı @tr e=milk v=milk ; Aldi @de e=tote ; Aldi Süd @en e=tote ; bei Aldi @de e=tote ; at Aldi @en e=tote ; ekmek aldı @tr e=bread ; süper lig maçı @tr e=receipt
faturayı hallederim @tr c=gloves v=- ; internet düştü @tr c=gloves ; düştü @tr c=gloves ; alışveriş yaparken @tr e=tote v=tote ; parken @de e=car ; Falschparken @de e=car
Koç üniversitesi kitap @tr e=books v=books ; koce @pl e=linen ; kocyk @de e=linen ; koc @pl e=linen ; sahne kurulumu @tr c=gloves v=- e=receipt ; Sahne @de g=milk ; Schlagsahne @en g=milk
ev toplantısı @tr c=gloves v=coffee ; rafı düzeltmek @tr v=- ; zelten @de v=backpack ; Zelt @de v=backpack ; Zeltlager @en v=backpack ; otomatik ödeme talimatı @tr c=gloves g=- e=receipt v=-
yaş pasta @tr g=- c=gloves e=cake v=cake ; Şok @tr c=gloves g=- e=tote ; fişi prize sok @tr g=- c=gloves ; sok @pl g=juice ; soki @de g=juice
canı çeken yesin @tr c=gloves g=- e=receipt v=- ; cani @it c=dog g=dog ; i cani @de c=dog ; maça gidiyoruz @tr v=football c=gloves g=- ; maçã @pt g=apple ; maçãs @de g=apple
maca @pt g=apple ; çorba kasesi @tr c=gloves g=- e=receipt v=- ; yeni kase @tr g=- e=receipt ; video kaset @tr g=- e=receipt ; Meet the neighbours @en v=- ; thé @fr g=tea
thé vert @de g=tea ; du thé @en g=tea ; Meet the neighbours @de v=-
Pide al @tr g=bread c=bread e=bread ; 2 pide al @tr g=bread ; Pide cita al médico @tr g=- ; Kira payı @tr e=keys ; Kira Mart @tr e=keys ; Kira ocak ayı @tr e=keys
Bad schrubben @de c=spray e=duck ; Bad ist dran @de c=spray e=duck ; Bad dreckig @de c=spray e=duck ; Gäste-Bad @de c=spray e=duck ; Bad und Klo @de e=duck ; Bad sauber machen @de c=spray e=duck
Bin out @en c=trashbag ; Bin is full @en c=trashbag ; New bin @en c=trashbag ; Outside bin @en c=trashbag ; Kitchen bin @en c=trashbag
Vet bills @en e=stethoscope ; Vet bills @de e=stethoscope ; Vet tomorrow @en e=stethoscope v=stethoscope ; Pay vet @en e=stethoscope ; Plant food @en c=wateringcan e=plant ; Plant care @en c=wateringcan ; Plant watering @en c=wateringcan
Bin duty @en c=trashbag ; Bin rota @en c=trashbag ; Glass bin @en c=trashbag ; House plant @en c=wateringcan e=plant ; Plant pot @en c=wateringcan e=plant ; Plant pots @en c=wateringcan e=plant ; Buy plant @en c=wateringcan e=plant ; Couches @en e=sofa
Bad-Dienst @de c=spray e=duck ; Bad Dienst @de c=spray e=duck ; Bad diese Woche @de c=spray e=duck ; Wer macht Bad? @de c=spray e=duck ; Bad: Lisa @de c=spray e=duck ; Bad & Küche putzen @de c=spray e=duck ; Bad Reiniger @de e=duck ; Bad-Plan @de c=spray ; Bad nächste Woche @de c=spray
Resto samedi @fr e=bowl ; Resto italien @fr e=bowl ; Resto 45€ @fr e=bowl ; Resto hier soir @fr e=bowl ; Achat livre @fr e=books ; Nouveau livre @fr e=books ; Caution rendue @fr e=keys ; Ranger chambre @fr c=sofa ; Carnet de timbres @fr g=- e=box
Noche de bolos @es e=bowling ; Partida de bolos @es e=bowling ; Bolos con el piso @es e=bowling ; Bolsas de té @es g=tea ; Súper 30€ @es e=tote
Treinkosten @nl e=suitcase ; Treinretour @nl e=suitcase ; Pistoletjes @nl g=bread ; Noten @nl g=nuts ; Praxis @nl e=drill ; Carta da buttare @it c=bluebin ; Remontowe @pl e=wrench ; Pagar portes @pt e=box ; Portes CTT @pt e=box
Poes voeren @nl c=cat v=cat ; Poes voeren @de c=cat ; Hackbraten @de g=meat ; Hackbällchen @de g=meat ; Hackepeter @de g=meat ; Weißtee @de g=tea ; Magentee @de g=tea ; Ostfriesentee @de g=tea
Einparken @de e=car ; Anwohnerparken @de e=car
Bin men @en c=trashbag ; Change bin @en c=trashbag ; Feed plant @en c=wateringcan e=plant ; Plant sitting @en c=wateringcan e=plant ; Power 40 @en e=bulb
Plant kopen @nl c=wateringcan e=plant ; Plant verpotten @nl c=wateringcan e=plant ; Kamerplant @nl c=wateringcan e=plant ; Nieuwe plant @nl c=wateringcan e=plant ; Poes @nl c=cat ; Bierzelt @nl g=beer
Bad (Lisa) @de c=spray e=duck ; Bad gründlich @de c=spray e=duck ; Bad, Küche, Flur @de c=spray ; Spül machen @de c=dishes ; Spül erledigen @de c=dishes ; Limokiste @de g=can ; Käsetoast @de g=cheese
Morgentee @de g=tea ; Ei Dotter @de g=eggs ; Tiefgaragenparken @de e=car ; Kurzparken @de e=car ; Quittung Aldi @de e=tote ; Zeltstangen @de v=backpack ; Bierzelt @de g=beer ; Caution Lisa @fr e=keys
Duchas @es c=duck e=duck ; Planchas @es c=iron ; Regarlas @es c=wateringcan ; Té Earl Grey @es g=tea ; Carnes @es g=meat ; Pastelitos @es e=cake ; 2 pere mature @it g=pear
Remontować łazienkę @pl e=wrench ; Nowe gary @pl e=pan ; Çöpe @tr c=trashbag ; Caution Lisa @de e=receipt ; Bad gründlich @nl c=gloves ; Spül machen @en c=gloves ; Plant kopen @de e=receipt
Hoy te toca a ti @es g=- ; Plantillas @en c=gloves ; Hallo, bin unterwegs. @en c=gloves ; Plant planting @en c=wateringcan
Chocolattee @de g=tea ; chocolatée @de g=chocolate ; portée @de g=- ; kaset @de g=- ; bierze @de g=- ; bierze @nl g=- ; regarder @es c=gloves ; planche @es c=gloves ; tê-lo @es g=-
grand-père @it g=- ; treinta @nl e=receipt ; treino @nl e=receipt ; remonter @pl e=receipt
`;

const PHOTO_OF = { c: choreThing, g: groceryThing, e: expenseThing, v: eventThing, p: postThing };

for (const entry of PHOTOS.trim().split(/ ; |\n/)) {
	const [, input = '', ui, checks = ''] = /^(.*) @(\w\w) (.*)$/.exec(entry) ?? [];
	for (const check of checks.split(' ')) {
		const [name, expected] = check.split('=') as [keyof typeof PHOTO_OF, string];
		test(`${PHOTO_OF[name].name}(${input}) in ${ui}`, () => {
			assert.equal(PHOTO_OF[name](input, ui as Locale) ?? '-', expected);
		});
	}
}
