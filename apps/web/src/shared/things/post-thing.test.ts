import assert from 'node:assert/strict';
import test from 'node:test';
import { postThing } from './post-thing';

// What people write on the board. A wrong photo is worse than none, so the sentences without one
// matter as much as the others.
const POSTS: ReadonlyArray<readonly [text: string, thing: ReturnType<typeof postThing>]> = [
	['Wer kauft Klopapier?', 'toiletpaper'],
	['Wer bringt Klopapier und Spülmittel mit?', 'toiletpaper'],
	['Die Küchenrolle ist leer', 'kitchenroll'],
	['Altpapier ist voll, bitte rausbringen', 'bluebin'],
	['Die Spülmaschine ist kaputt. Morgen kommt jemand zwischen 9 und 12.', 'dishes'],
	['Wir brauchen Spülmittel', 'dishsoap'],
	['Die Glühbirne im Bad ist kaputt', 'bulb'],
	['Kann mir jemand beim Aufhängen der Lampe im Flur helfen?', 'bulb'],
	['Die Heizung im Bad wird nicht richtig warm.', 'radiator'],
	['Neue WLAN-Daten hängen am Kühlschrank.', 'router'],
	['Kann jemand das Paket bei Müller im Erdgeschoss abholen?', 'box'],
	['Das alte Sofa aus dem Flur nehmen wir mit runter.', 'sofa'],
	['Wer hilft am Samstag beim Umzug?', 'box'],
	['Ich habe Kuchen mitgebracht', 'cake'],
	['Der Wasserkocher ist kaputt', 'kettle'],
	['Die Dusche ist verstopft', 'duck'],
	['Der Schlüssel liegt bei Frau Kaya im 2. Stock.', 'keys'],
	['Der Müll wurde nicht abgeholt.', 'trashbag'],
	['Hat jemand Zucker?', 'salt'],
	['Who is buying toilet paper?', 'toiletpaper'],
	['The light bulb in the bathroom is broken', 'bulb'],
	['Can someone pick up my parcel at the post office?', 'box'],
	['The dishwasher is broken', 'dishes'],
	['Who takes out the bins?', 'trashbag'],
	['¿Quién compra papel higiénico?', 'toiletpaper'],
	['La bombilla del baño no funciona', 'bulb'],
	['Am Mittwoch wird von 9 bis 11 Uhr das Wasser abgestellt.', undefined],
	['In der Küche tropft der Wasserhahn', undefined],
	['Bitte keine Schuhe im Flur stehen lassen', undefined],
	['Das Licht im Treppenhaus geht nicht', undefined],
	['Bitte Fenster zu, wenn es regnet', undefined],
	['Die Nebenkostenabrechnung ist da', undefined],
	['Frau Müller aus dem ersten Stock hat geklingelt', undefined],
	['Hier ist die Anzeige: https://example.org/regal', undefined],
	['Im Wohnzimmer zieht es', undefined],
	['Ich bin am Wochenende nicht da', undefined],
	['Bin krank, bitte nicht klingeln', undefined],
	['Unser neuer Tisch kommt am Montag', undefined],
	['Bathroom light is flickering', undefined],
	['Wir bestellen am Freitag beim Inder. Alle sind dabei.', undefined],
];

for (const [text, thing] of POSTS) {
	test(`${text} -> ${thing ?? 'no photo'}`, () => assert.equal(postThing(text), thing));
}
