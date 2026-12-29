import type { Currency } from '@/core/validators/currencies';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';

/** The countries (ISO 3166) that pay with each currency; what is missing here gets the euro. */
const COUNTRIES: Partial<Record<Currency, string>> = {
	AED: 'AE',
	AFN: 'AF',
	ALL: 'AL',
	AMD: 'AM',
	AOA: 'AO',
	ARS: 'AR',
	AUD: 'AU CC CX KI NF NR TV',
	AWG: 'AW',
	AZN: 'AZ',
	BAM: 'BA',
	BBD: 'BB',
	BDT: 'BD',
	BHD: 'BH',
	BIF: 'BI',
	BMD: 'BM',
	BND: 'BN',
	BOB: 'BO',
	BRL: 'BR',
	BSD: 'BS',
	BTN: 'BT',
	BWP: 'BW',
	BYN: 'BY',
	BZD: 'BZ',
	CAD: 'CA',
	CDF: 'CD',
	CHF: 'CH LI',
	CLP: 'CL',
	CNY: 'CN',
	COP: 'CO',
	CRC: 'CR',
	CUP: 'CU',
	CVE: 'CV',
	CZK: 'CZ',
	DJF: 'DJ',
	DKK: 'DK FO GL',
	DOP: 'DO',
	DZD: 'DZ',
	EGP: 'EG',
	ERN: 'ER',
	ETB: 'ET',
	FJD: 'FJ',
	FKP: 'FK',
	GBP: 'GB GG GS IM JE',
	GEL: 'GE',
	GHS: 'GH',
	GIP: 'GI',
	GMD: 'GM',
	GNF: 'GN',
	GTQ: 'GT',
	GYD: 'GY',
	HKD: 'HK',
	HNL: 'HN',
	HTG: 'HT',
	HUF: 'HU',
	IDR: 'ID',
	ILS: 'IL PS',
	INR: 'IN',
	IQD: 'IQ',
	IRR: 'IR',
	ISK: 'IS',
	JMD: 'JM',
	JOD: 'JO',
	JPY: 'JP',
	KES: 'KE',
	KGS: 'KG',
	KHR: 'KH',
	KMF: 'KM',
	KPW: 'KP',
	KRW: 'KR',
	KWD: 'KW',
	KYD: 'KY',
	KZT: 'KZ',
	LAK: 'LA',
	LBP: 'LB',
	LKR: 'LK',
	LRD: 'LR',
	LSL: 'LS',
	LYD: 'LY',
	MAD: 'EH MA',
	MDL: 'MD',
	MGA: 'MG',
	MKD: 'MK',
	MMK: 'MM',
	MNT: 'MN',
	MOP: 'MO',
	MRU: 'MR',
	MUR: 'MU',
	MVR: 'MV',
	MWK: 'MW',
	MXN: 'MX',
	MYR: 'MY',
	MZN: 'MZ',
	NAD: 'NA',
	NGN: 'NG',
	NIO: 'NI',
	NOK: 'BV NO SJ',
	NPR: 'NP',
	NZD: 'CK NU NZ PN TK',
	OMR: 'OM',
	PAB: 'PA',
	PEN: 'PE',
	PGK: 'PG',
	PHP: 'PH',
	PKR: 'PK',
	PLN: 'PL',
	PYG: 'PY',
	QAR: 'QA',
	RON: 'RO',
	RSD: 'RS',
	RUB: 'RU',
	RWF: 'RW',
	SAR: 'SA',
	SBD: 'SB',
	SCR: 'SC',
	SDG: 'SD',
	SEK: 'SE',
	SGD: 'SG',
	SHP: 'AC SH TA',
	SLE: 'SL',
	SOS: 'SO',
	SRD: 'SR',
	SSP: 'SS',
	STN: 'ST',
	SYP: 'SY',
	SZL: 'SZ',
	THB: 'TH',
	TJS: 'TJ',
	TMT: 'TM',
	TND: 'TN',
	TOP: 'TO',
	TRY: 'TR',
	TTD: 'TT',
	TWD: 'TW',
	TZS: 'TZ',
	UAH: 'UA',
	UGX: 'UG',
	USD: 'AS BQ EC FM GU IO MH MP PR PW SV TC TL UM US VG VI',
	UYU: 'UY',
	UZS: 'UZ',
	VES: 'VE',
	VND: 'VN',
	VUV: 'VU',
	WST: 'WS',
	XAF: 'CF CG CM GA GQ TD',
	XCD: 'AG AI DM GD KN LC MS VC',
	XCG: 'CW SX',
	XOF: 'BF BJ CI GW ML NE SN TG',
	XPF: 'NC PF WF',
	YER: 'YE',
	ZAR: 'ZA',
	ZMW: 'ZM',
	ZWG: 'ZW',
};

/** The country's currency; the euro for the countries that have it and for unknown codes. */
function currencyOfCountry(country: string): Currency {
	const code = country.toUpperCase();
	const found = Object.entries(COUNTRIES).find(([, list]) => list.split(' ').includes(code));
	return (found?.[0] as Currency | undefined) ?? DEFAULT_CURRENCY;
}

type LocaleWithZones = Intl.Locale & { getTimeZones?: () => string[]; timeZones?: string[] };

/** Outside the euro only: a time zone in none of these countries says nothing. */
function currencyOfTimeZone(timeZone: string): Currency | null {
	for (const [currency, list] of Object.entries(COUNTRIES)) {
		for (const country of list.split(' ')) {
			const locale = new Intl.Locale(`und-${country}`) as LocaleWithZones;
			if ((locale.getTimeZones?.() ?? locale.timeZones)?.includes(timeZone)) {
				return currency as Currency;
			}
		}
	}
	return null;
}

/**
 * The currency somebody most likely pays with. The time zone comes first: it tells where a device
 * is, while many outside the United States run theirs in American English.
 */
export function suggestCurrency(languages: readonly string[], timeZone: string): Currency {
	const nearby = currencyOfTimeZone(timeZone);
	if (nearby) return nearby;
	if (timeZone.startsWith('Europe/')) return DEFAULT_CURRENCY;
	for (const language of languages) {
		const country = /-([A-Z]{2})\b/.exec(language)?.[1];
		if (country) return currencyOfCountry(country);
	}
	return DEFAULT_CURRENCY;
}
