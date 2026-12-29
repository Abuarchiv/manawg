import type { ChoreRule, EventRule, ExpenseRule, GroceryRule } from '../../things/rules';

type Words = readonly string[];

/**
 * The words one language contributes to the text recognition. Entries are whole words or phrases
 * in lowercase with every inflected form spelled out; compare them through `foldText`.
 */
export interface Lexicon {
	shopping: {
		/** Measures and counting marks that follow an amount: "2 kg", "3x". */
		units: Words;
		/** Containers that follow an amount: "2 bottles". */
		packaging: Words;
		/** Joins an amount to the item and is not part of its name: "2 packs of oat milk". */
		connectors: Words;
		/** Connectors that are also dropped behind an amount without a unit: "2 of oat milk". */
		bareConnectors: Words;
		/** After a container these make it the item itself: "20 cups with lids". */
		noContents: Words;
		/** Behind a measure these keep the input whole, as the half belongs to it: "1 litre et demi". */
		halves?: Words;
		/**
		 * Of `units` and `packaging`, those that are ordinary words elsewhere ("net curtain"). Under
		 * another interface language they count only glued to the amount or before a connector.
		 */
		weakUnits?: Words;
		/** Of `units` and `packaging`, those that make the number before them no count in a date. */
		uncounted?: Words;
		/** Names that open with a unit or container word, so it stays in the name: "pot noodles". */
		compounds?: Words;
		/**
		 * Preserved forms of fresh produce: they show its photo but stand in the pantry aisle ("passierte
		 * Tomaten"). Matched against folded text.
		 */
		preserved: RegExp | null;
	};
	money: {
		/** Written behind or before an amount, by the currency they name. */
		currencyWords: Readonly<Record<string, Words>>;
		/**
		 * Label the total of a post only where they open a clause right before the amount, written in
		 * lowercase: Dutch "samen" is also the German noun "Samen" (seeds).
		 */
		totalOpeners?: Words;
	};
	dates: {
		today: Words;
		tomorrow: Words;
		dayAfterTomorrow: Words;
		/** "in 1 day", and "in # days" for more. Hermes has no `Intl.RelativeTimeFormat` to ask. */
		countedDays: readonly [string, string];
		next: Words;
		/** Sunday to Saturday: abbreviations and inflections that `Intl` does not give. */
		weekdayExtra: readonly [Words, Words, Words, Words, Words, Words, Words];
		/**
		 * Sunday to Saturday: short names that are a word of their own, so they count only with a
		 * capital and a time right behind: "Sat 8pm".
		 */
		weekdayShort: readonly [Words, Words, Words, Words, Words, Words, Words];
		/**
		 * Of `weekdayShort`, those that only this language's `at` words may follow: Spanish "Sal a las
		 * 20:00" means "leave at eight".
		 */
		weekdayOwnAt?: Words;
		/**
		 * Of `weekdayShort`, those that are ordinary words or names elsewhere ("Mo", "Dom"). Under
		 * another interface language they count only before this language's `at` or hour words.
		 */
		weekdayShortOwnUi?: Words;
		/**
		 * Of `at`, words that mean something else elsewhere (Italian "alle"). Under another interface
		 * language a bare number behind them is an hour only from 13 on, or behind a day of theirs.
		 */
		weakAt?: Words;
		/** Words of another language's `at` that are ordinary words here: Portuguese "um". */
		ordinaryAt?: Words;
		/** Of `until`, those that under another interface language need a clock or `rangeFrom`. */
		weakUntil?: Words;
		/** Of `countedNouns`, those that count only for this interface language: "7 man". */
		ownCountedNouns?: Words;
		/** Of `capitalizedMonths`, those that count only for this interface language: "1 Set". */
		ownMonths?: Words;
		/** Month names that under another interface language count only behind a day: "3 mag". */
		dayFirstAbroad?: Words;
		/** Dotted short names that are no ordinary word, so they count in lowercase: "vie.". */
		weekdayLowercase: Words;
		/** Introduces a time: "at 7". */
		at: Words;
		/** Follows the hour: "19 Uhr". */
		hourWords: Words;
		/** Hour words that alone rather count hours: they need minutes or a range. */
		countedHours: Words;
		/** Make a number before them a count, not an hour: "um 10 Minuten", "ab 10 Leute". */
		countedNouns: Words;
		/** Joins the two hours of a range: "19 bis 21 Uhr". */
		until: Words;
		/** Like `until`, but only behind a `between` word: "zwischen 18 und 20 Uhr". */
		and: Words;
		between: Words;
		/** Opens a range that names no clock, so it needs the evening: "from 6 to 8 at night". */
		rangeFrom: Words;
		/** Words before an hour and the minutes they add to it: "quarter to 8". */
		minutesBefore: readonly (readonly [string, number])[];
		/** Words behind an hour after `at`, and the minutes they add to it: "a las 8 y media". */
		minutesAfter: readonly (readonly [string, number])[];
		/** Joins an hour after `at` to its minutes: "a las 10 y 30". */
		minuteJoiner: Words;
		/** Before a number they leave open which time is meant: "half 8". */
		unclearClock: Words;
		/** Joins a day to its month: "5 de enero", "3rd of May". */
		of: Words;
		/** Follows the day of the month in a date: "3rd", "3.". */
		ordinals: Words;
		/** Phrases that hold the word for tomorrow but mean the morning. */
		notTomorrow: Words;
		/** Afternoon or evening: next to an hour below 12 they mean the 24-hour one after noon. */
		pm: Words;
		/** Night: like `pm` for hours from 6 to 11, smaller ones stay in the morning. */
		night: Words;
		/** Greetings that hold a word of `pm` or `night` but say nothing about an hour. */
		notPm: Words;
		/** Months that are an ordinary word unless written with a capital: "may". */
		capitalizedMonths: Words;
		/** Of `capitalizedMonths`, those that also count in lowercase behind a day: "3 ocak". */
		dayFirstMonths?: Words;
		/** Inflected month names that `Intl` does not give, with their number. */
		monthExtra?: readonly (readonly [string, number])[];
		/** Other phrases for a day ahead, with their offset: "fra due giorni". */
		inDays?: readonly (readonly [string, number])[];
		/** Before a day of the month, so the number behind it starts no range: "le 15 à 19h". */
		dayMarkers?: Words;
		/** As written, right before an hour: "à 8 heures" is a time although "8 heures" is not. */
		hourIntroducers?: Words;
		/** An hour word with what follows it in a duration: "8 uur lang". */
		durationAfter?: Words;
		/** Words of `at` that name a part of the day: behind them "3 friends" is a count. */
		dayPartAt?: Words;
		/** What may follow a bare hour from 1 to 6 behind `dayPartAt`. */
		dayPartFollowers?: Words;
		/** Behind the digits of an hour, a form that gives no certain time; matched folded. */
		unclearAfter?: RegExp;
	};
	/** Words whose accents decide what they are. */
	spelling?: {
		/** Under another interface language they count only as written here: "çar" is not "car". */
		accented?: Words;
		/** Never written with an accent: "są" is not "sa". */
		unaccented?: Words;
	};
	receipts: {
		/** Labels the sum of a receipt. */
		total: Words;
		/** Labels an interim sum, which a total beats. */
		subtotal: Words;
		/** Labels a line that is no purchase: cash, change, tax. */
		ignore: Words;
		/** Like `ignore`, but only on a line of its own: a Dutch "blik" is a can. */
		ignoreAlone?: Words;
		/**
		 * Like `ignoreAlone`, but a shop or an item elsewhere ("BAR 12,90" is a sea bass): only under
		 * this interface language or beside another label of this language.
		 */
		ignoreAtHome?: Words;
		/**
		 * Words that collide abroad and count like `ignore` under this interface language: a Dutch
		 * "PIN bon". Matched as written, so Turkish "ÜST" is no German "USt".
		 */
		ownIgnore?: Words;
		/**
		 * Tax abbreviations that are ordinary words elsewhere (Dutch "vat" is a keg): they label a
		 * line only beside a rate or with no other word on it.
		 */
		taxLabels?: Words;
		paidBy: Words;
		/** How something was paid, so "paid by card" names no person. */
		paymentMeans: Words;
	};
	/**
	 * Words that pick the photo of a text, one pattern per rule of `shared/things/rules.ts`, matched
	 * against folded text. Null where the language has no word for it.
	 */
	things: {
		chores: Record<ChoreRule, RegExp | null>;
		groceries: Record<GroceryRule, RegExp | null>;
		expenses: Record<ExpenseRule, RegExp | null>;
		events: Record<EventRule, RegExp | null>;
	};
	/** Stripped from a post, as written, before it is matched; flags `iu`. */
	post: {
		/** Only looks like a thing: German "ich bin" is no bin. */
		noThing: RegExp | null;
		/** Where something happens, which is not what a post is about: the lamp "im Flur". */
		place: RegExp | null;
	};
}
