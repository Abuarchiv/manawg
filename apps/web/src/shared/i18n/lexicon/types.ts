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
		/** After a container these make it the item itself: "20 cups with lids". */
		noContents: Words;
	};
	money: { currencyWords: Words };
	dates: {
		today: Words;
		tomorrow: Words;
		dayAfterTomorrow: Words;
		next: Words;
		/** Sunday to Saturday: abbreviations and inflections that `Intl` does not give. */
		weekdayExtra: readonly [Words, Words, Words, Words, Words, Words, Words];
		/** Introduces a time: "at 7". */
		at: Words;
		/** Follows the hour: "19 Uhr". */
		hourWords: Words;
		/** Phrases that hold the word for tomorrow but mean the morning. */
		notTomorrow: Words;
	};
	receipts: {
		/** Labels the sum of a receipt. */
		total: Words;
		/** Labels a line that is no purchase: cash, change, tax. */
		ignore: Words;
		paidBy: Words;
	};
}
