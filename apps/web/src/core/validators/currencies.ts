/**
 * The currencies a flat can keep its books in: every ISO 4217 code in everyday use.
 *
 * Amounts are stored as whole numbers of the smallest unit people pay with, so the list a code
 * stands in decides what the stored numbers mean. Moving a code to another list changes every
 * amount already saved in it. The digits are fixed here because engines disagree: ISO gives the
 * forint two decimals, browsers write it without any.
 *
 * Free of zod so client code can check a currency without shipping the schema library.
 */
const WITHOUT_DECIMALS = [
	...['AFN', 'ALL', 'BIF', 'CLP', 'COP', 'DJF', 'GNF', 'HUF', 'IDR', 'IQD', 'IRR', 'ISK', 'JPY'],
	...['KMF', 'KPW', 'KRW', 'LAK', 'LBP', 'MGA', 'MMK', 'PKR', 'PYG', 'RWF', 'SOS', 'SYP', 'UGX'],
	...['VND', 'VUV', 'XAF', 'XOF', 'XPF', 'YER'],
] as const;

const THREE_DECIMALS = ['BHD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND'] as const;

const TWO_DECIMALS = [
	...['AED', 'AMD', 'AOA', 'ARS', 'AUD', 'AWG', 'AZN', 'BAM', 'BBD', 'BDT', 'BMD', 'BND', 'BOB'],
	...['BRL', 'BSD', 'BTN', 'BWP', 'BYN', 'BZD', 'CAD', 'CDF', 'CHF', 'CNY', 'CRC', 'CUP', 'CVE'],
	...['CZK', 'DKK', 'DOP', 'DZD', 'EGP', 'ERN', 'ETB', 'EUR', 'FJD', 'FKP', 'GBP', 'GEL', 'GHS'],
	...['GIP', 'GMD', 'GTQ', 'GYD', 'HKD', 'HNL', 'HTG', 'ILS', 'INR', 'JMD', 'KES', 'KGS', 'KHR'],
	...['KYD', 'KZT', 'LKR', 'LRD', 'LSL', 'MAD', 'MDL', 'MKD', 'MNT', 'MOP', 'MRU', 'MUR', 'MVR'],
	...['MWK', 'MXN', 'MYR', 'MZN', 'NAD', 'NGN', 'NIO', 'NOK', 'NPR', 'NZD', 'PAB', 'PEN', 'PGK'],
	...['PHP', 'PLN', 'QAR', 'RON', 'RSD', 'RUB', 'SAR', 'SBD', 'SCR', 'SDG', 'SEK', 'SGD', 'SHP'],
	...['SLE', 'SRD', 'SSP', 'STN', 'SZL', 'THB', 'TJS', 'TMT', 'TOP', 'TRY', 'TTD', 'TWD', 'TZS'],
	...['UAH', 'USD', 'UYU', 'UZS', 'VES', 'WST', 'XCD', 'XCG', 'ZAR', 'ZMW', 'ZWG'],
] as const;

export type Currency =
	| (typeof WITHOUT_DECIMALS)[number]
	| (typeof TWO_DECIMALS)[number]
	| (typeof THREE_DECIMALS)[number];

/** What a flat has until somebody chooses, and what rows without a currency are in. */
export const DEFAULT_CURRENCY = 'EUR' satisfies Currency;

export const SUPPORTED_CURRENCIES: readonly [Currency, ...Currency[]] = [
	DEFAULT_CURRENCY,
	...[...WITHOUT_DECIMALS, ...TWO_DECIMALS, ...THREE_DECIMALS]
		.filter((code) => code !== DEFAULT_CURRENCY)
		.sort(),
];

const KNOWN: ReadonlySet<unknown> = new Set(SUPPORTED_CURRENCIES);
const DIGITS = new Map<string, 0 | 3>([
	...WITHOUT_DECIMALS.map((code) => [code, 0] as const),
	...THREE_DECIMALS.map((code) => [code, 3] as const),
]);

export function isSupportedCurrency(value: unknown): value is Currency {
	return KNOWN.has(value);
}

/** Decimal places of an amount in this currency: 2 for the euro, 0 for the yen, 3 for the dinar. */
export function currencyDigits(currency: string): 0 | 2 | 3 {
	return DIGITS.get(currency) ?? 2;
}
