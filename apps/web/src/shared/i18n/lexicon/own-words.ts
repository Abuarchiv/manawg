import type { ChoreRule, EventRule, ExpenseRule, GroceryRule } from '../../things/rules';
import type { Locale } from '../locale';

export interface OwnWords {
	chores?: Partial<Record<ChoreRule, RegExp>>;
	groceries?: Partial<Record<GroceryRule, RegExp>>;
	expenses?: Partial<Record<ExpenseRule, RegExp>>;
	events?: Partial<Record<EventRule, RegExp>>;
}

// "Bad" is also English, so not inside an English phrase.
const BAD =
	/(?<!\b(?:my|not|so|too|out)[ -])\bbad\b(?![ -](?:food|weather|milk|news|smell|day|idea|luck|habits?|taste)\b)/;
// Not "cane sugar".
const CANE = /(?<!sugar |candy )\bcan[ei]\b(?! sugar)/;
const ALDI = /\baldi\b/;

/**
 * Photo words that count only for this interface language, as they are ordinary words elsewhere:
 * French "pommes" are no German fries, a Turkish "kat" is no Dutch cat. Each one carries the full
 * reading of its language, however narrowly the lexicon takes it for the other interfaces.
 */
export const OWN_WORDS: Partial<Record<Locale, OwnWords>> = {
	de: {
		groceries: {
			beer: /\bbier(?!z(?!elt|apf))/,
			can: /(?<!\ben )\bcola\b|\bdose\b|\blimo(?!usin)/,
			corn: /\bmais\b/,
			cheese: /kase(?!t(?:i|\b))/, // Not Turkish "kaset".
			eggs: /\bei\b/,
			oil: /\bol\b/,
			// Not "guarantee", "committee", "Komitee" or a French "-tée".
			tea: /\w+(?<!feuille|komi|guaran|commit|set|por|chan|res|vi|arre|exci|mon|je|trai|ache|chocola)tee\b/,
		},
		chores: { dishes: /spul(?!len\b|letjes?\b)/, 'spray:bathroom': BAD },
		expenses: {
			car: /(?<!ya)parken/,
			duck: BAD,
			fries: /\bpommes\b/,
			tote: ALDI,
		},
		events: { backpack: /\bzelt/ },
	},
	en: {
		groceries: { can: /(?<!\ben )\bcola\b/ },
		// "bin" alone is German "I am", "plant" German "plans" and "vet" Dutch "fat".
		chores: {
			// Not "ich bin", "bin gleich da" or a path.
			trashbag: /(?<!\bich |\/)\bbins?\b(?!\/| (?:ich|gleich|unterwegs)\b)/,
			// Not Spanish "plantilla".
			wateringcan: /\b(?:re|house)?plant(?:s|ed|ing|ers?|ation)?\b/,
		},
		expenses: {
			bulb: /\bpower\b/,
			mat: /\brug\b/,
			plant: /\b(?:house)?plants?\b/,
			sofa: /\bcouches\b/,
			stethoscope: /\bvet\b/,
			tote: ALDI,
		},
	},
	es: {
		groceries: {
			bread: /\bpan\b/,
			can: /(?<!\ben )\bcola\b/,
			meat: /\bcarnes?\b/,
			oil: /\baceite\b/,
			salt: /\bsal\b/,
			// "Te toca" is the pronoun.
			tea: /(?<!-)\bte\b(?!-| (?:toca|tocan|debo|debe|devuelvo|quiero|paso|pago|mando|aviso|lo|la|los|las|has|he|vas)\b)/,
		},
		chores: {
			duck: /\bducha/,
			iron: /\bplanch(?:a|as|o|ar|ado|ando)\b/,
			wateringcan: /\bregar(?:l[aoe]s?)?\b/,
		},
		expenses: {
			bowling: /\bbolos\b/,
			cake: /\bpastelitos?\b/,
			duck: /\bducha/,
			tote: /\bsuper\b|\baldi\b/,
		},
	},
	fr: {
		groceries: { apple: /^pommes$/ },
		chores: { 'sofa:tidy': /^ranger\b/ },
		expenses: {
			books: /\blivres?\b/,
			bowl: /^resto\b/,
			box: /\btimbres?\b/,
			keys: /^caution\b(?![:!])|\bcaution rendue\b/,
			tote: ALDI,
		},
		events: { keys: /\bproprio\b/ },
	},
	it: {
		groceries: {
			cloth: /\bpanno\b/,
			corn: /\bmais\b/,
			dog: CANE,
			pear: /(?<!-)\bper[ae]\b/,
			plaster: /\bbende\b/,
		},
		chores: {
			bluebin:
				/(?<!con la |con )\bcarta\b(?! (?:igienica|assorbente|forno|da forno|(?:da )?cucina|di credito|d['’]identita|prepagata))/,
			dog: CANE,
			leaves: /\bprato\b/,
		},
		expenses: { dog: CANE },
	},
	nl: {
		groceries: {
			beer: /\bbier(?!z(?!elt|apf))/,
			cat: /\bkat\b/,
			corn: /\bmais\b/,
			nuts: /\bnoten\b/,
		},
		chores: { cat: /\bkat\b|\bpoes\b/, wateringcan: /\bplant\b|kamerplant/ },
		expenses: {
			cat: /\bkat\b|\bpoes\b/,
			drill: /\bpraxis\b/,
			pan: /\b(?:nieuwe|een|oude|onze|grote|kleine) pan\b/,
			plant: /\bplant\b/,
			'suitcase:travel': /\btrein(?!ta\b|o\b|ad|ar)/,
			tote: ALDI,
		},
	},
	pl: {
		groceries: { cat: /\bkotu\b/, juice: /\bsok\b/, salt: /\bsoli\b/ },
		chores: { cat: /\bkotu\b/, dishes: /\bgary\b/, dog: /\bpsy\b/ },
		expenses: {
			cat: /\bkotu\b/,
			linen: /\bkoc\b/,
			pan: /\bgary\b/,
			wrench: /\bremont(?!er?\b)/,
		},
		events: { mat: /\bjog[aei]\b/ },
	},
	pt: {
		groceries: {
			apple: /\bmaca\b/,
			basil: /^(\d+ )?salsa$/,
			honey: /\bmel\b/,
			nuts: /\bnoz\b/,
			salt: /\bsal\b/,
		},
		chores: { broom: /\bcave\b/ },
		expenses: { box: /\bportes\b/ },
	},
	tr: {
		groceries: {
			battery: /\bpili?\b/,
			can: /\bkola\b/,
			honey: /\bbal\b/,
			salt: /\btuz\b/,
		},
		chores: { duck: /\bdus\b/, trashbag: /\bcop(e)?\b/ },
		expenses: {
			'disco:party': /\bparti\b/,
			duck: /\bdus\b(?! jeli)/,
			keys: /^kira\b/,
			tote: /\bsok\b/,
		},
	},
};
