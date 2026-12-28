import assert from 'node:assert/strict';
import test from 'node:test';
import { DESCRIPTION_MAX_LENGTH } from './expense-constants';
import { MAX_IMPORT_COLUMNS, MAX_IMPORT_ROWS } from './import-body';
import type { ParsedExpense, RejectedRow } from './import-types';

const {
	collectUniqueNames,
	describeParsedExpenseWarning,
	findMappingConflicts,
	matchMembers,
	parseSplidCsv,
	parseSplitwiseCsv,
} = await import('./import-parsers');
const { parseAmountToCents } = await import('./import-amounts');

test('parseSplitwiseCsv recovers the payer share from their net-balance column', () => {
	// Splitwise CSV convention: each person's column holds their NET balance for the row
	// (paid - ownShare for the payer, -share for everyone else), not their raw share. Taking
	// Math.abs() of every column would read the payer's net balance as their share, which is
	// wrong whenever the split is not 50/50 and would discard the real custom split as
	// unrepairable drift instead of importing it.
	const csv = [
		'Date,Description,Cost,Currency,Anna,Bob',
		'2026-01-15,Miete,30.00,EUR,20.00,-20.00',
	].join('\n');

	const [expense] = parseSplitwiseCsv(csv, 'EUR');
	assert.ok(expense, 'expected one parsed expense');
	assert.equal(expense.amountCents, 3000);
	assert.equal(expense.paidByName, 'Anna');
	assert.equal(expense.warnings.includes('custom_splits_discarded'), false);

	const anna = expense.splits.find((s) => s.memberName === 'Anna');
	const bob = expense.splits.find((s) => s.memberName === 'Bob');
	// Anna paid 30 and her own share was 10 (net +20 = paid - ownShare).
	assert.equal(anna?.amountCents, 1000);
	// Bob's column already is his share (net -20 = -share).
	assert.equal(bob?.amountCents, 2000);
	assert.equal((anna?.amountCents ?? 0) + (bob?.amountCents ?? 0), expense.amountCents);
});

test('parseSplitwiseCsv flags settle-up rows with a payment_row warning', () => {
	const english = [
		'Date,Description,Category,Cost,Currency,Anna,Ben',
		'2024-01-10,Payment,Payment,25.00,EUR,25.00,-25.00',
		'2024-01-11,Pizza,Food,20.00,EUR,10.00,-10.00',
	].join('\n');
	const german = [
		'Datum;Beschreibung;Kategorie;Kosten;Währung;Anna;Ben',
		'10.01.2024;Zahlung;Zahlung;25,00;EUR;25,00;-25,00',
		'11.01.2024;Pizza;Essen;20,00;EUR;10,00;-10,00',
	].join('\n');

	for (const parsed of [
		parseSplitwiseCsv(english, 'EUR', [], 'en'),
		parseSplitwiseCsv(german, 'EUR', [], 'de'),
	]) {
		assert.equal(parsed.length, 2);
		assert.ok(parsed[0]?.warnings.includes('payment_row'));
		assert.equal(parsed[1]?.warnings.includes('payment_row'), false);
	}
	assert.equal(
		describeParsedExpenseWarning('payment_row').key,
		'expenses-import.warnings.paymentRow',
	);
});

test('parseSplitwiseCsv and parseSplidCsv read Spanish column headers', () => {
	const splitwise = [
		'Fecha;Descripción;Categoría;Coste;Moneda;Ana;Ben',
		'10/01/2024;Pago;Pago;25,00;EUR;25,00;-25,00',
		'11/01/2024;Pizza;Comida;20,00;EUR;10,00;-10,00',
		'12/01/2024;Saldo total;;0,00;EUR;0,00;0,00',
	].join('\n');
	const parsed = parseSplitwiseCsv(splitwise, 'EUR', [], 'es');
	assert.equal(parsed.length, 2);
	assert.equal(parsed[1]?.date, '2024-01-11T12:00:00.000Z');
	assert.equal(parsed[1]?.amountCents, 2000);
	assert.ok(parsed[0]?.warnings.includes('payment_row'));
	assert.deepEqual(parsed[1]?.splits.map((split) => split.memberName).sort(), ['Ana', 'Ben']);

	const splid = [
		'Fecha;Descripción;Importe;Pagado por;Participantes;Moneda',
		'11/01/2024;Pizza;20,00;Ana;Ana, Ben;EUR',
	].join('\n');
	const [expense] = parseSplidCsv(splid, 'EUR', [], 'es');
	assert.equal(expense?.date, '2024-01-11T12:00:00.000Z');
	assert.equal(expense?.paidByName, 'Ana');
	assert.equal(expense?.splits.length, 2);
});

test('parseSplitwiseCsv still handles an equal split correctly', () => {
	const csv = [
		'Date,Description,Cost,Currency,Anna,Bob',
		'2026-01-15,Miete,30.00,EUR,15.00,-15.00',
	].join('\n');

	const [expense] = parseSplitwiseCsv(csv, 'EUR');
	assert.ok(expense);
	const anna = expense.splits.find((s) => s.memberName === 'Anna');
	const bob = expense.splits.find((s) => s.memberName === 'Bob');
	assert.equal(anna?.amountCents, 1500);
	assert.equal(bob?.amountCents, 1500);
});

test('parseSplitwiseCsv reads UK slash dates day first for an English importer', () => {
	const csv = [
		'Date,Description,Cost,Currency,Anna,Bob',
		'25/12/2026,Gift,30.00,EUR,15.00,-15.00',
		'03/01/2026,Rent,30.00,EUR,15.00,-15.00',
	].join('\n');
	const rejected: RejectedRow[] = [];

	const parsed = parseSplitwiseCsv(csv, 'EUR', rejected, 'en');
	assert.deepEqual(
		parsed.map((expense) => expense.date),
		['2026-12-25T12:00:00.000Z', '2026-01-03T12:00:00.000Z'],
	);
	assert.deepEqual(rejected, []);
});

test('slash dates follow what the file shows, the UI language only settles an undecided one', () => {
	const splitwise = [
		'Date,Description,Cost,Currency,Anna,Bob',
		'03/04/2026,Pizza,30.00,EUR,15.00,-15.00',
		'25/04/2026,Rent,30.00,EUR,15.00,-15.00',
	].join('\n');
	const splid = [
		'Datum,Beschreibung,Betrag,Bezahlt von',
		'03/04/2026,Pizza,30,Anna',
		'25/04/2026,Rent,30,Anna',
	].join('\n');
	for (const [parse, csv] of [
		[parseSplitwiseCsv, splitwise],
		[parseSplidCsv, splid],
	] as const) {
		const rejected: RejectedRow[] = [];
		assert.deepEqual(
			parse(csv, 'EUR', rejected, 'de').map((expense) => expense.date),
			['2026-04-03T12:00:00.000Z', '2026-04-25T12:00:00.000Z'],
		);
		assert.deepEqual(rejected, []);
	}
	const monthFirst = splitwise.replace('25/04/2026', '04/25/2026');
	assert.equal(parseSplitwiseCsv(monthFirst, 'EUR', [], 'en')[0]?.date, '2026-03-04T12:00:00.000Z');
	const undecided = splitwise.replace('25/04/2026', '05/04/2026');
	assert.equal(parseSplitwiseCsv(undecided, 'EUR', [], 'de')[0]?.date, '2026-03-04T12:00:00.000Z');
	assert.equal(parseSplitwiseCsv(undecided, 'EUR', [], 'en')[0]?.date, '2026-04-03T12:00:00.000Z');
});

test('parseSplitwiseCsv reads unknown column names from the fixed column layout', () => {
	const csv = [
		'Data,Descrizione,Categorie,Costo totale,Valuta,Anna,Bob',
		'2026-01-15,Affitto,Casa,30.00,EUR,20.00,-20.00',
		'2026-01-16,Dollari,Casa,5.00,BTC,2.50,-2.50',
		'2026-01-17,Saldo totale, , ,EUR,5.00,-5.00',
	].join('\n');
	const rejected: RejectedRow[] = [];
	const parsed = parseSplitwiseCsv(csv, 'EUR', rejected, 'en');
	assert.deepEqual(
		parsed.map((e) => [e.date, e.description, e.amountCents, e.paidByName]),
		[['2026-01-15T12:00:00.000Z', 'Affitto', 3000, 'Anna']],
	);
	assert.deepEqual(parsed[0]?.splits, [
		{ memberName: 'Anna', amountCents: 1000 },
		{ memberName: 'Bob', amountCents: 2000 },
	]);
	assert.deepEqual(rejected, [
		{ line: 3, reason: 'currency_unsupported', description: 'Dollari (BTC)' },
	]);
});

test('parseSplitwiseCsv recognises the layout and reads its dates with one decision', () => {
	const read = (date: string, locale: 'de' | 'en') =>
		parseSplitwiseCsv(
			`Data,Opis,Kategoria,Koszt,Waluta,Anna,Bob\n${date},Zakupy,Inne,30.00,EUR,15.00,-15.00`,
			'EUR',
			[],
			locale,
		)[0]?.date;
	assert.equal(read('04-25-2026', 'en'), '2026-04-25T12:00:00.000Z');
	assert.equal(read('25-04-2026', 'de'), '2026-04-25T12:00:00.000Z');
	assert.equal(read('05-04-2026', 'de'), '2026-05-04T12:00:00.000Z');
	assert.equal(read('05-04-2026', 'en'), '2026-04-05T12:00:00.000Z');
});

test('parseSplitwiseCsv never reads a currency column it cannot name as the flat one', () => {
	const csv = [
		'Date,Description,Category,Cost,Devise,Anna,Bob',
		'2026-01-16,Dollar,Food,5.00,USD,2.50,-2.50',
	].join('\n');
	assert.equal(parseSplitwiseCsv(csv, 'EUR')[0]?.currency, 'USD');
});

test('parseSplitwiseCsv does not guess columns when the layout does not fit', () => {
	// Plain amounts per person do not balance to zero, so these are not Splitwise net columns.
	const shares = [
		'Quando,Cosa,Tipo,Quanto,Valuta,Anna,Bob',
		'2026-01-15,Pizza,Food,30.00,EUR,15.00,15.00',
	].join('\n');
	const reordered = ['Cosa,Quando,Quanto,Valuta,Anna', 'Pizza,2026-01-15,30.00,EUR,0'].join('\n');
	for (const csv of [shares, reordered]) assert.deepEqual(parseSplitwiseCsv(csv, 'EUR'), []);
});

test('parseSplidCsv finds the header row below a title line', () => {
	const csv = [
		'Summer flat',
		'',
		'Datum;Beschreibung;Betrag;Bezahlt von;Teilnehmer',
		'15.01.2026;Pizza;12,00;Anna;Anna, Bob',
		'kaputt;Strom;12,00;Anna;Anna',
	].join('\n');
	const rejected: RejectedRow[] = [];
	assert.equal(parseSplidCsv(csv, 'EUR', rejected)[0]?.amountCents, 1200);
	assert.deepEqual(rejected, [{ line: 5, reason: 'date_invalid', description: 'Strom' }]);
});

test('matchMembers ignores letters that only differ by Turkish or Polish marks', () => {
	const members = [
		{ id: 'isil', name: 'Isil' },
		{ id: 'bak', name: 'Bak' },
	];
	const matched = matchMembers(['Işıl', 'Bąk'], members);
	assert.equal(matched.get('Işıl'), 'isil');
	assert.equal(matched.get('Bąk'), 'bak');
});

test('matchMembers keeps members apart who differ only by such a mark', () => {
	const members = [
		{ id: 'plain', name: 'Bak' },
		{ id: 'accented', name: 'Bąk' },
	];
	assert.equal(matchMembers(['Bąk'], members).get('Bąk'), 'accented');
	assert.equal(matchMembers(['bak'], members).get('bak'), 'plain');
	assert.equal(matchMembers(['Bák'], members).get('Bák'), null);
});

test('matchMembers does not guess between short names that differ by one letter', () => {
	const members = [{ id: 'tim', name: 'Tim' }];
	assert.equal(matchMembers(['Tom'], members).get('Tom'), null);
	assert.equal(matchMembers(['Jo'], [{ id: 'al', name: 'Al' }]).get('Jo'), null);
	assert.equal(matchMembers(['Anna'], [{ id: 'hana', name: 'Hana' }]).get('Anna'), null);
});

test('matchMembers still suggests longer names and flags them as fuzzy', () => {
	const fuzzy = new Set<string>();
	const matched = matchMembers(['Katharina'], [{ id: 'k', name: 'Katarina' }], fuzzy);
	assert.equal(matched.get('Katharina'), 'k');
	assert.deepEqual([...fuzzy], ['Katharina']);
	const exact = new Set<string>();
	assert.equal(matchMembers(['TIM'], [{ id: 'tim', name: 'Tim' }], exact).get('TIM'), 'tim');
	assert.equal(exact.size, 0);
});

test('matchMembers never reuses a member that another name already matches exactly', () => {
	const members = [{ id: 'katarina', name: 'Katarina' }];
	const matched = matchMembers(['Katarina', 'Katharina'], members);
	assert.equal(matched.get('Katarina'), 'katarina');
	assert.equal(matched.get('Katharina'), null);
});

test('matchMembers leaves a name unmatched when two members are equally close', () => {
	const members = [
		{ id: 'marcel', name: 'Marcel' },
		{ id: 'marcal', name: 'Marcal' },
	];
	const fuzzy = new Set<string>();
	assert.equal(matchMembers(['Marcol'], members, fuzzy).get('Marcol'), null);
	assert.equal(fuzzy.size, 0);
});

test('matchMembers does not match a blank import name to a blank-named member', () => {
	const fuzzy = new Set<string>();
	const matched = matchMembers(['', '   '], [{ id: 'blank', name: '' }], fuzzy);
	assert.equal(matched.get(''), null);
	assert.equal(matched.get('   '), null);
	assert.equal(fuzzy.size, 0);
});

test('matchMembers preserves insertions and deletions at the allowed length difference', () => {
	for (const [raw, memberName] of [
		['ABXCDE', 'ABCDE'],
		['ABCDE', 'ABXCDE'],
		['ABXYCDEFGHI', 'ABCDEFGHI'],
		['ABCDEFGHI', 'ABXYCDEFGHI'],
	] as const) {
		const fuzzy = new Set<string>();
		assert.equal(
			matchMembers([raw], [{ id: 'member', name: memberName }], fuzzy).get(raw),
			'member',
		);
		assert.deepEqual([...fuzzy], [raw]);
	}
	assert.equal(matchMembers(['ABCD'], [{ id: 'member', name: 'ABCDE' }]).get('ABCD'), null);
});

test('matchMembers skips edit-distance scans for impossible Splid CSV name lengths', (t) => {
	const raw = 'a'.repeat(100_000);
	const csv = `Date,Description,Amount,Payer\n2026-10-30,Shared groceries,12.00,${raw}`;
	const [expense] = parseSplidCsv(csv, 'EUR');
	assert.ok(expense);
	assert.equal(expense.paidByName, raw);
	const members = Array.from({ length: 20 }, (_, index) => ({
		id: `member-${index}`,
		name: `Roommate Number${index}`,
	}));
	// Reject algorithmic work rather than relying on a machine-dependent time limit.
	t.mock.method(String.prototype, 'charCodeAt', () => {
		assert.fail('An impossible length difference must not enter the edit-distance scan');
	});
	const fuzzy = new Set<string>();
	assert.equal(matchMembers(collectUniqueNames([expense]), members, fuzzy).get(raw), null);
	assert.equal(fuzzy.size, 0);
});

test('parsers report rows they cannot read instead of dropping them silently', () => {
	const splitwise = [
		'Date,Description,Cost,Currency,Anna,Bob',
		'2026-01-15,Miete,30.00,EUR,15.00,-15.00',
		'kaputt,Strom,30.00,EUR,15.00,-15.00',
		'2026-01-16,Wasser,abc,EUR,15.00,-15.00',
	].join('\n');
	const rejected: RejectedRow[] = [];
	assert.equal(parseSplitwiseCsv(splitwise, 'EUR', rejected).length, 1);
	assert.deepEqual(rejected, [
		{ line: 3, reason: 'date_invalid', description: 'Strom' },
		{ line: 4, reason: 'amount_invalid', description: 'Wasser' },
	]);

	const splid = [
		'Datum,Beschreibung,Betrag,Bezahlt von,Teilnehmer',
		'2026-01-15,Pizza,12.00,,Anna',
	].join('\n');
	const splidRejected: RejectedRow[] = [];
	assert.equal(parseSplidCsv(splid, 'EUR', splidRejected).length, 0);
	assert.deepEqual(splidRejected, [{ line: 2, reason: 'payer_missing', description: 'Pizza' }]);
});

test('a row in an unknown currency is reported, never imported', () => {
	const splitwise = [
		'Date,Description,Cost,Currency,Anna,Bob',
		'2026-01-15,Miete,30.00,EUR,15.00,-15.00',
		'2026-01-16,Dollar,5.00,BTC,2.50,-2.50',
	].join('\n');
	const rejected: RejectedRow[] = [];
	const parsed = parseSplitwiseCsv(splitwise, 'EUR', rejected);
	assert.deepEqual(
		parsed.map((row) => row.description),
		['Miete'],
	);
	assert.deepEqual(rejected, [
		{ line: 3, reason: 'currency_unsupported', description: 'Dollar (BTC)' },
	]);

	const splid = [
		'Datum,Beschreibung,Betrag,Währung,Bezahlt von,Teilnehmer',
		'2026-01-15,Pizza,12.00,EUR,Anna,Anna;Bob',
		'2026-01-16,Franken,12.00,BTC,Anna,Anna;Bob',
	].join('\n');
	const splidRejected: RejectedRow[] = [];
	assert.deepEqual(
		parseSplidCsv(splid, 'EUR', splidRejected).map((row) => row.description),
		['Pizza'],
	);
	assert.deepEqual(splidRejected, [
		{ line: 3, reason: 'currency_unsupported', description: 'Franken (BTC)' },
	]);
});

test('a Splitwise row with several payers is reported, not booked on one of them', () => {
	const csv = [
		'Date,Description,Cost,Currency,A,B,C,D',
		'2026-01-15,Dinner,100.00,EUR,25.00,25.00,-25.00,-25.00',
	].join('\n');
	const rejected: RejectedRow[] = [];
	assert.equal(parseSplitwiseCsv(csv, 'EUR', rejected).length, 0);
	assert.deepEqual(rejected, [{ line: 2, reason: 'multiple_payers', description: 'Dinner' }]);
});

test('parseSplitwiseCsv keeps expenses whose description starts with "Total" and skips the balance footer', () => {
	const csv = [
		'Date,Description,Cost,Currency,Anna,Bob',
		'2026-01-15,TotalEnergies fuel,50.00,EUR,25.00,-25.00',
		',Total balance, ,EUR,0.00,0.00',
	].join('\n');
	const rejected: RejectedRow[] = [];
	const parsed = parseSplitwiseCsv(csv, 'EUR', rejected);
	assert.deepEqual(
		parsed.map((e) => e.description),
		['TotalEnergies fuel'],
	);
	assert.equal(rejected.length, 0);
});

test('imported descriptions are capped at the description limit without a trailing space', () => {
	const long = `${'a'.repeat(DESCRIPTION_MAX_LENGTH - 1)} ${'b'.repeat(100)}`;
	const splitwise = [
		'Date,Description,Cost,Currency,Anna,Bob',
		`2026-01-15,${long},30.00,EUR,20.00,-20.00`,
	];
	const splid = [
		'Datum,Beschreibung,Betrag,Bezahlt von,Teilnehmer',
		`2026-01-15,${long},12.00,Anna,Anna`,
	];
	const expected = 'a'.repeat(DESCRIPTION_MAX_LENGTH - 1);
	assert.equal(parseSplitwiseCsv(splitwise.join('\n'), 'EUR')[0]?.description, expected);
	assert.equal(parseSplidCsv(splid.join('\n'), 'EUR')[0]?.description, expected);
});

test('parseAmountToCents rejects a thousands group that starts with zero', () => {
	assert.equal(parseAmountToCents('0,001', 'EUR'), null);
	assert.equal(parseAmountToCents('0,125', 'EUR'), null);
	assert.equal(parseAmountToCents('1,234', 'EUR'), 123400);
});

test('parseSplitwiseCsv gives up on a header with more columns than MAX_IMPORT_COLUMNS', () => {
	const columns = Array.from({ length: MAX_IMPORT_COLUMNS + 1 }, (_, i) => `p${i}`);
	const rows = Array.from({ length: 50_000 }, () => 'bad,x,1.00');
	const csv = [['Date', 'Description', 'Cost', ...columns].join(','), ...rows].join('\n');
	const rejected: RejectedRow[] = [];
	assert.deepEqual(parseSplitwiseCsv(csv, 'EUR', rejected), []);
	assert.equal(rejected.length, 0);
});

test('both parsers stop collecting rows once the row limit is exceeded', () => {
	const bad = Array.from({ length: 10_000 }, () => 'bad,x,1.00,Anna');
	const splitwise = ['Date,Description,Cost,Anna,Bob', ...bad].join('\n');
	const splid = ['Datum,Beschreibung,Betrag,Bezahlt von', ...bad].join('\n');
	for (const parse of [parseSplitwiseCsv, parseSplidCsv]) {
		const rejected: RejectedRow[] = [];
		parse(parse === parseSplitwiseCsv ? splitwise : splid, 'EUR', rejected);
		assert.ok(rejected.length > MAX_IMPORT_ROWS, 'the overflow stays detectable');
		assert.ok(rejected.length <= MAX_IMPORT_ROWS + 1);
	}
	const good = Array.from({ length: 10_000 }, () => '2026-01-15,x,1.00,Anna');
	const parsed = parseSplidCsv(
		['Datum,Beschreibung,Betrag,Bezahlt von', ...good].join('\n'),
		'EUR',
	);
	assert.equal(parsed.length, MAX_IMPORT_ROWS + 1);
});

test('mapping conflicts require own keys for prototype-sensitive payer names', () => {
	const expense: ParsedExpense = {
		date: '2026-01-15',
		description: 'Dinner',
		amountCents: 100,
		currency: 'EUR',
		paidByName: 'constructor',
		splits: [{ memberName: 'toString', amountCents: 100 }],
		warnings: [],
	};
	assert.deepEqual(findMappingConflicts([expense], {}), ['constructor', 'toString']);

	const mapping = Object.fromEntries([['__proto__', 'valid-member-id']]);
	assert.equal(Object.hasOwn(mapping, '__proto__'), true);
	assert.deepEqual(
		findMappingConflicts([{ ...expense, paidByName: '__proto__', splits: [] }], mapping),
		[],
	);
});

test('mapping conflicts report names that are mapped to null', () => {
	const expense: ParsedExpense = {
		date: '2026-01-15',
		description: 'Dinner',
		amountCents: 100,
		currency: 'EUR',
		paidByName: 'Alice',
		splits: [{ memberName: 'Bob', amountCents: 100 }],
		warnings: [],
	};
	assert.deepEqual(findMappingConflicts([expense], { Alice: null, Bob: 'bob-id' }), ['Alice']);
});
