import type { ChoreRule, EventRule, ExpenseRule, GroceryRule } from '../../things/rules';
import type { Locale } from '../locale';

export interface OwnWords {
	chores?: Partial<Record<ChoreRule, RegExp>>;
	groceries?: Partial<Record<GroceryRule, RegExp>>;
	expenses?: Partial<Record<ExpenseRule, RegExp>>;
	events?: Partial<Record<EventRule, RegExp>>;
}

/**
 * Photo words that count only for this interface language, as they are ordinary words elsewhere:
 * French "pommes" are no German fries, a Turkish "kat" is no Dutch cat. The words every interface
 * reads are in each language's lexicon.
 */
export const OWN_WORDS: Partial<Record<Locale, OwnWords>> = {
	de: {
		groceries: {
			can: /(?<!\ben )\bcola\b|\bdose\b/,
			corn: /\bmais\b/,
			cheese: /\bkase\b/,
			oil: /\bol\b/,
		},
	},
	en: {
		groceries: { can: /(?<!\ben )\bcola\b/ },
		// "bin" alone is German "I am", "plant" German "plans" and "vet" Dutch "fat".
		chores: {
			trashbag:
				/\b(?:kitchen|bathroom|outside|outdoor|indoor|food|new|old|big|small) bin\b|(?<!\bich )\bbin (?:out|is|full|needs|smells)\b/,
			wateringcan: /\bplant (?:food|care|feed|watering)\b/,
		},
		expenses: { plant: /\bplant (?:food|care|feed|watering)\b/, stethoscope: /\bvet\b/ },
	},
	es: {
		groceries: {
			bread: /\bpan\b/,
			can: /(?<!\ben )\bcola\b/,
			oil: /\baceite\b/,
			salt: /\bsal\b/,
		},
		chores: { duck: /\bducha\b/ },
		expenses: { duck: /\bducha\b/ },
	},
	fr: {
		groceries: { apple: /^pommes$/ },
	},
	it: {
		groceries: {
			cloth: /\bpanno\b/,
			corn: /\bmais\b/,
			dog: /\bcan[ei]\b/,
			plaster: /\bbende\b/,
		},
		chores: {
			bluebin: /(?<!con )\bcarta\b(?! (?:igienica|assorbente|forno|da|di credito))/,
			dog: /\bcani\b/,
			leaves: /\bprato\b/,
		},
		expenses: { dog: /\bcani\b/ },
	},
	nl: {
		groceries: { cat: /\bkat\b/, corn: /\bmais\b/ },
		chores: { cat: /\bkat\b/ },
		expenses: { cat: /\bkat\b/, pan: /\b(?:nieuwe|een|oude|onze|grote|kleine) pan\b/ },
	},
	pl: {
		groceries: { cat: /\bkotu\b/, juice: /\bsok\b/, salt: /\bsoli\b/ },
		chores: { cat: /\bkotu\b/, dishes: /\bgary\b/, dog: /\bpsy\b/ },
		expenses: { cat: /\bkotu\b/, linen: /\bkoc\b/ },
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
	},
	tr: {
		groceries: {
			battery: /\bpili?\b/,
			can: /\bkola\b/,
			honey: /\bbal\b/,
			salt: /\btuz\b/,
		},
		chores: { duck: /\bdus\b/, trashbag: /\bcop\b/ },
		expenses: {
			'disco:party': /\bparti\b/,
			duck: /\bdus\b(?! jeli)/,
			keys: /^kira\b/,
			tote: /^sok$/,
		},
	},
};
