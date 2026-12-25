import { choreThing, eventThing, groceryThing, type Thing } from './index';

/** Only looks like a thing: German "ich bin" is no bin, Frau Müller no "Müll", an address no topic. */
const NO_THING = /https?:\/\/\S+|\bich bin\b|\bbin ich\b|(?:^|[.,;!?]\s*)bin\b|\bmüllers?\b/giu;

/** Where something happens is not what a post is about: the lamp "im Flur", the parcel "bei Müller". */
const PLACE =
	/\b(?:im|am|beim?|(?:in|an|bei|auf|vor|aus|neben|unter|hinter) (?:de[rmn]|die|das)|(?:in|at|on|by|near|from) (?:the|my|our)|(?:en|de) (?:el|la|los|las)|del) [\p{L}-]+/giu;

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

function topicThing(text: string): Thing | undefined {
	const thing = eventThing(text);
	if (!thing) return undefined;
	const misleading = MISLEADING.has(thing);
	if (misleading || LOOSE.has(thing)) {
		const product = groceryThing(text);
		// "Spülmaschine" is the machine here, not its tabs.
		if (product && product !== 'water' && product !== 'detergent') return product;
	}
	if (!misleading) return thing;
	// The chores know the kettle and the shower by their own names.
	const named = (thing === 'kettle' || thing === 'duck') && choreThing(text) === thing;
	return named ? thing : undefined;
}

/** Photo of what a post is about; undefined for posts whose words are enough. */
export function postThing(text: string): Thing | undefined {
	const words = text.replace(NO_THING, ' ');
	const topic = topicThing(words.replace(PLACE, ' '));
	if (topic) return topic;
	// "beim Umzug" looks like a place as well.
	const thing = topicThing(words);
	return thing && !ROOMS.has(thing) ? thing : undefined;
}
