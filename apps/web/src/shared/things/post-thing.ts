import { LEXICONS } from '../i18n/lexicon/index';
import type { Lexicon } from '../i18n/lexicon/types';
import type { Locale } from '../i18n/locale';
import { choreThing, eventThing, groceryThing, type Thing } from './index';

/** One pattern of every language, so that a match of one never changes what the next one sees. */
const anyOf = (part: 'noThing' | 'place', ...more: string[]) =>
	new RegExp(
		[
			...more,
			...Object.values(LEXICONS).flatMap((lexicon: Lexicon) => lexicon.post[part]?.source ?? []),
		].join('|'),
		'giu',
	);

/** Links are no words in any language. */
const NO_THING = anyOf('noThing', String.raw`https?:\/\/\S+`);
const PLACE = anyOf('place');

/** Photos of words that in a sentence mostly mean something else: cut off water is no bottle. */
const MISLEADING: ReadonlySet<Thing> = new Set<Thing>([
	'broom',
	'mop',
	'spray',
	'brush',
	'cloth',
	'water',
	'shampoo',
	'kettle',
	'duck',
]);

/** Photos of rooms, wrong as soon as the sentence only happens there. */
const ROOMS: ReadonlySet<Thing> = new Set<Thing>(['dishes', 'pan', 'sofa', 'fridge']);

/** Words of chores and shops that also come with a product: "Spülmittel", "Einkauf". */
const LOOSE: ReadonlySet<Thing> = new Set<Thing>(['toilet', 'tote', 'dishes']);

function topicThing(text: string, ui: Locale): Thing | undefined {
	const thing = eventThing(text, ui);
	if (!thing) return undefined;
	const misleading = MISLEADING.has(thing);
	if (misleading || LOOSE.has(thing)) {
		const product = groceryThing(text, ui);
		// "Spülmaschine" is the machine here, not its tabs.
		if (product && product !== 'water' && product !== 'detergent') return product;
	}
	if (!misleading) return thing;
	// The chores know the kettle and the shower by their own names.
	const named = (thing === 'kettle' || thing === 'duck') && choreThing(text, ui) === thing;
	return named ? thing : undefined;
}

/** Photo of what a post is about; undefined for posts whose words are enough. */
export function postThing(text: string, ui: Locale): Thing | undefined {
	const words = text.replace(NO_THING, ' ');
	const topic = topicThing(words.replace(PLACE, ' '), ui);
	if (topic) return topic;
	// "beim Umzug" looks like a place as well.
	const thing = topicThing(words, ui);
	return thing && !ROOMS.has(thing) ? thing : undefined;
}
