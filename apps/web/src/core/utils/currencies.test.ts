import assert from 'node:assert/strict';
import test from 'node:test';

const { parseAmount, formatAmountInput } = await import('./amount');
const { currencySign, formatMoney } = await import('./money');
const { suggestCurrency } = await import('./suggest-currency');
const { SUPPORTED_CURRENCIES } = await import('../validators/currencies');
const { LOCALES } = await import('../../shared/i18n/locale');

test('what is written into an amount field reads back as the same amount', () => {
	for (const currency of SUPPORTED_CURRENCIES) {
		for (const locale of LOCALES) {
			for (const amount of [0, 5, 1250, 1_234_567, 1_000_000_000]) {
				assert.equal(
					parseAmount(formatAmountInput(amount, currency, locale), currency, locale),
					amount,
					`${amount} ${currency} ${locale}`,
				);
				// Pasted from the app itself: with sign and thousands.
				assert.equal(
					parseAmount(formatMoney(amount, currency, { locale }), currency, locale),
					amount,
					formatMoney(amount, currency, { locale }),
				);
			}
		}
	}
});

test('amounts follow the decimals of their currency', () => {
	assert.equal(parseAmount('1200', 'JPY', 'de'), 1200);
	assert.equal(parseAmount('1.200', 'JPY', 'de'), 1200);
	assert.equal(parseAmount('1,200', 'JPY', 'en'), 1200);
	assert.equal(parseAmount('12,50', 'JPY', 'de'), null);
	assert.equal(parseAmount('.5', 'JPY', 'en'), null);
	assert.equal(parseAmount('1.234', 'KWD', 'en'), 1234);
	assert.equal(parseAmount('1,234', 'KWD', 'en'), 1_234_000);
	assert.equal(parseAmount('1,234', 'KWD', 'de'), 1234);
	assert.equal(parseAmount('1.234', 'KWD', 'de'), 1_234_000);
	assert.equal(parseAmount('12,5', 'KWD', 'de'), 12_500);
	assert.equal(parseAmount('12,50 zł', 'PLN', 'pl'), 1250);
	assert.equal(parseAmount('CHF 12.50', 'CHF', 'de'), 1250);
	assert.equal(parseAmount('12,50 €', 'CHF', 'de'), null);
	assert.equal(formatMoney(1200, 'JPY', { locale: 'en' }), '¥1,200');
	assert.equal(formatMoney(1250, 'USD', { locale: 'en' }), '$12.50');
	assert.equal(formatMoney(12_500, 'KWD', { locale: 'de' }), '12,500\u00a0KWD');
});

test('every currency has a sign without digits', () => {
	for (const currency of SUPPORTED_CURRENCIES) {
		for (const locale of LOCALES) assert.match(currencySign(currency, locale).sign, /^\D+$/);
	}
	assert.deepEqual(currencySign('CZK', 'de'), { sign: 'Kč', first: false });
	assert.deepEqual(currencySign('USD', 'en'), { sign: '$', first: true });
});

test('the suggested currency follows the place before the language', () => {
	assert.equal(suggestCurrency(['en-US'], 'Europe/Berlin'), 'EUR');
	assert.equal(suggestCurrency(['de-DE'], 'Europe/Zurich'), 'CHF');
	assert.equal(suggestCurrency(['en-US'], 'America/New_York'), 'USD');
	assert.equal(suggestCurrency(['en-GB'], 'Asia/Tokyo'), 'JPY');
	assert.equal(suggestCurrency(['pt-BR'], 'UTC'), 'BRL');
	assert.equal(suggestCurrency(['de'], 'UTC'), 'EUR');
});

test('old and new names of a time zone lead to the same currency', () => {
	const expected = {
		INR: ['Asia/Kolkata', 'Asia/Calcutta'],
		VND: ['Asia/Ho_Chi_Minh', 'Asia/Saigon'],
		UAH: ['Europe/Kyiv', 'Europe/Kiev'],
		ARS: ['America/Argentina/Buenos_Aires', 'America/Buenos_Aires'],
		EUR: ['Atlantic/Canary', 'Europe/Sofia'],
	};
	for (const [currency, zones] of Object.entries(expected)) {
		for (const zone of zones) assert.equal(suggestCurrency(['en-US'], zone), currency, zone);
	}
});
