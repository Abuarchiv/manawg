import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import {
	buildExportSummaryFromCounts,
	formatExpenseSplitsForExport,
	getExportSectionHeaders,
	parseRecurringSplitsForExport,
	toCsv,
} from './export';

const tables = Object.fromEntries(
	[
		'announcementComments',
		'announcements',
		'auditEvents',
		'choreCompletions',
		'chores',
		'expensePayments',
		'expenseSplits',
		'expenses',
		'memberAbsences',
		'recurringExpenses',
		'shoppingItems',
		'wgChatMessages',
		'wgEvents',
		'wgInventoryItems',
		'wgMembers',
	].map((name) => [name, {}]),
);
mock.module('@/core/db', { namedExports: { db: {}, ...tables } });
const { mapExpenseRows, mapRecurringRows } = await import('./export-queries-finance');
const { mapInventoryRows, mapMemberRows, mapShoppingRows } = await import(
	'./export-queries-household'
);
const { mapAnnouncementRows, mapAuditRows, mapChatMessageRows } = await import(
	'./export-queries-community'
);

const ROW = {
	id: 'e1',
	description: 'Reis, Bohnen',
	category: 'groceries',
	amountCents: -123456,
	currency: 'EUR',
	paidBy: 'Anna',
	paidByMemberId: 'm1',
	imageUrl: null,
	occurredAt: '2026-03-30T10:30:00.000Z',
	splits: [
		{ debtor: 'Ben', amountCents: 6000 },
		{ debtor: 'Cem', amountCents: 5 },
	],
};
const HEADERS = getExportSectionHeaders('expenses');

test('the German CSV keeps the semicolon separator and the decimal comma', () => {
	assert.equal(
		toCsv([ROW], HEADERS),
		'﻿id;description;category;amount;currency;paidBy;paidByMemberId;imageUrl;occurredAt;splits\n' +
			'e1;Reis, Bohnen;groceries;-1234,56;EUR;Anna;m1;;2026-03-30 12:30;"Ben: 60,00; Cem: 0,05"',
	);
	assert.equal(toCsv([ROW], HEADERS, 'de', 'Europe/Berlin'), toCsv([ROW], HEADERS));
});

test('the English CSV separates with a comma and writes a decimal point', () => {
	assert.equal(
		toCsv([ROW], HEADERS, 'en', 'Europe/Berlin'),
		'﻿id,description,category,amount,currency,paidBy,paidByMemberId,imageUrl,occurredAt,splits\n' +
			'e1,"Reis, Bohnen",groceries,-1234.56,EUR,Anna,m1,,2026-03-30 12:30,Ben: 60.00; Cem: 0.05',
	);
});

test('a cell holding the separator is quoted in its own locale only', () => {
	const rows = [{ name: 'a;b', other: 'c,d', quote: 'say "hi"' }];
	assert.equal(toCsv(rows, [], 'de', 'Europe/Berlin'), '﻿name;other;quote\n"a;b";c,d;"say ""hi"""');
	assert.equal(toCsv(rows, [], 'en', 'Europe/Berlin'), '﻿name,other,quote\na;b,"c,d","say ""hi"""');
});

test('a notice of the app is written out in the chat export, a deleted message is not', () => {
	const row = {
		id: 'c1',
		senderMemberId: null,
		kind: 'system',
		body: null,
		systemKind: 'expense.created',
		systemPayload: { actorName: 'Ben', description: 'Rice', amountCents: 450, currency: 'EUR' },
		imageUrl: null,
		replyToMessageId: null,
		editedAt: null,
		deletedAt: null,
		createdAt: new Date('2026-12-01T10:00:00Z'),
	};
	const bodies = (...rows: object[]) =>
		mapChatMessageRows(rows as never, new Map(), 'en', 'Europe/Berlin').map(({ body }) => body);
	assert.deepEqual(
		bodies(
			row,
			{ ...row, systemPayload: { actorName: 'Ben', description: 'Rice' } },
			{ ...row, systemKind: 'member.joined', systemPayload: { name: 'Cem' } },
			{ ...row, systemKind: 'member.joined', systemPayload: null },
			{ ...row, systemKind: 'later.kind' },
			{ ...row, deletedAt: new Date() },
			{ ...row, systemKind: null, body: 'Hi' },
		),
		[
			'Ben added Rice for €4.50.',
			'Ben added Rice.',
			'Cem joined the flat.',
			'Someone joined the flat.',
			'System message',
			null,
			'Hi',
		],
	);
});

test('the summary lists every section with its count', () => {
	const summary = buildExportSummaryFromCounts({ members: 2 } as never);
	assert.equal(summary.length, 14);
	assert.deepEqual(summary[0], { key: 'members', count: 2 });
	assert.deepEqual(summary[1], { key: 'expenses', count: 0 });
});

const NAMES = new Map([['m1', 'Anna']]);
const AT = new Date('2026-03-30T10:30:00.000Z');
const STORED = 'Anna hat Putzplan aktualisiert.';

function localizedRows(locale: 'de' | 'en') {
	const expense = (category: string) =>
		({ ...ROW, category, occurredAt: AT, imageUrl: null, amountCents: 100, id: category }) as never;
	const recurring = {
		id: 'r1',
		category: 'housing',
		paidByMemberId: 'm1',
		nextDueAt: AT,
		createdAt: AT,
	};
	const shopping = (boughtAt: Date | null) =>
		({
			id: 's',
			name: 'Milch',
			quantity: null,
			addedByMemberId: 'm1',
			boughtAt,
			createdAt: AT,
		}) as never;
	return {
		categories: ['groceries', 'housing', 'transport', 'other', 'unknown'].map(
			(code) => mapExpenseRows([expense(code)], NAMES, new Map(), locale)[0]?.category,
		),
		recurring: mapRecurringRows([recurring as never], NAMES, locale)[0]?.category,
		status: [shopping(AT), shopping(null)].map(
			(item) => mapShoppingRows([item], NAMES, locale)[0]?.status,
		),
		audit: mapAuditRows(
			[
				{
					id: 'a1',
					memberId: 'm1',
					eventType: 'chore.updated',
					entityType: 'chore',
					summary: STORED,
					metadataJson: JSON.stringify({ title: 'Bins' }),
					createdAt: AT,
				},
				{
					id: 'a2',
					memberId: 'm1',
					eventType: 'chore.updated',
					entityType: 'chore',
					summary: STORED,
					metadataJson: null,
					createdAt: AT,
				},
			],
			NAMES,
			locale,
			'Europe/Berlin',
		).map((row) => row.summary),
	};
}

test('the German export keeps its category names, shopping status and stored audit sentence', () => {
	const rows = localizedRows('de');
	assert.deepEqual(rows.categories, [
		'Lebensmittel',
		'Wohnen & Nebenkosten',
		'Mobilität',
		'Sonstiges',
		'Sonstiges',
	]);
	assert.equal(rows.recurring, 'Wohnen & Nebenkosten');
	assert.deepEqual(rows.status, ['erledigt', 'offen']);
	assert.deepEqual(rows.audit, [STORED, STORED]);
});

test('the English export names categories and status in English and re-renders the audit sentence', () => {
	const rows = localizedRows('en');
	assert.deepEqual(rows.categories, ['Groceries', 'Housing', 'Transport', 'Other', 'Other']);
	assert.equal(rows.recurring, 'Housing');
	assert.deepEqual(rows.status, ['bought', 'open']);
	assert.match(rows.audit[0] ?? '', /^Anna updated .*Bins/);
	assert.equal(rows.audit[1], STORED);
});

const AT_CREATED = new Date('2026-03-30T10:00:00Z');
const INVENTORY = [
	{ id: 'i1', name: 'Milk', quantity: 1.5, unit: 'litre', threshold: 0.5, category: 'kitchen' },
	{ id: 'i2', name: 'Tape', quantity: 1, unit: 'roll', threshold: 0, category: 'legacy' },
].map((row) => ({ ...row, lastDecrementedAt: null, createdAt: AT_CREATED }));

test('the inventory export names unit and category in the reader language', () => {
	const de = mapInventoryRows(INVENTORY as never, 'de');
	assert.deepEqual(
		de.map((row) => [row.unit, row.category]),
		[
			['L', 'Küche'],
			['Rolle', 'Sonstiges'],
		],
	);
	const en = mapInventoryRows(INVENTORY as never, 'en');
	assert.deepEqual(
		en.map((row) => [row.unit, row.category]),
		[
			['L', 'Kitchen'],
			['roll', 'Other'],
		],
	);
});

test('CSV writes fractional numbers with the locale decimal mark', () => {
	const headers = ['name', 'quantity', 'threshold'];
	const rows = [{ name: 'Milk', quantity: 1.5, threshold: 3 }];
	assert.equal(
		toCsv(rows, headers, 'de', 'Europe/Berlin'),
		'\uFEFFname;quantity;threshold\nMilk;1,5;3',
	);
	assert.equal(
		toCsv(rows, headers, 'en', 'Europe/Berlin'),
		'\uFEFFname,quantity,threshold\nMilk,1.5,3',
	);
});

test('the members export carries role and move-out date', () => {
	const rows = mapMemberRows([
		{ id: 'm1', name: 'Anna', role: 'admin', createdAt: AT, deactivatedAt: null },
		{
			id: 'm2',
			name: 'Dora',
			role: 'member',
			createdAt: AT,
			deactivatedAt: new Date('2026-09-01T08:00:00.000Z'),
		},
	] as never);
	assert.deepEqual(
		rows.map((row) => [row.role, row.deactivatedAt]),
		[
			['admin', ''],
			['member', '2026-09-01T08:00:00.000Z'],
		],
	);
	const headers = getExportSectionHeaders('members');
	assert.equal(
		toCsv(rows, headers, 'en', 'Europe/Berlin'),
		'\uFEFFid,name,role,createdAt,deactivatedAt\nm1,Anna,admin,2026-03-30 12:30,\nm2,Dora,member,2026-03-30 12:30,2026-09-01 10:00',
	);
});

test('expense splits carry the debtor name, the ISO settled instant and fall back to the id', () => {
	const settledAt = new Date('2026-03-01T10:00:00.000Z');
	assert.deepEqual(
		formatExpenseSplitsForExport(
			[
				{ debtorMemberId: 'm1', amountCents: 100, settledAt },
				{ debtorMemberId: 'm2', amountCents: 200, settledAt: null },
			],
			new Map([['m1', 'Ann']]),
		),
		[
			{
				debtorMemberId: 'm1',
				debtor: 'Ann',
				amountCents: 100,
				settledAt: '2026-03-01T10:00:00.000Z',
			},
			{ debtorMemberId: 'm2', debtor: 'm2', amountCents: 200, settledAt: null },
		],
	);
});

test('recurring splits name the debtor, fall back to the id and skip malformed entries', () => {
	const names = new Map([['m1', 'Ann']]);
	assert.deepEqual(
		parseRecurringSplitsForExport(
			'[{"debtorMemberId":"m1","amountCents":5},{"debtorMemberId":"zz","amountCents":6},{"debtorMemberId":"m1","amountCents":"7"}]',
			names,
		),
		[
			{ debtor: 'Ann', amountCents: 5 },
			{ debtor: 'zz', amountCents: 6 },
		],
	);
	assert.deepEqual(parseRecurringSplitsForExport('not json', names), []);
});

test('a pinned, resolved announcement keeps both dates and the resolver name', () => {
	const memberById = new Map([
		['m1', 'Anna'],
		['m2', 'Ben'],
	]);
	const rows = mapAnnouncementRows(
		[
			{
				id: 'a1',
				content: 'Heizung',
				kind: 'issue',
				status: 'resolved',
				authorMemberId: 'm1',
				imageUrl: null,
				pinnedAt: new Date('2026-09-01T08:00:00.000Z'),
				resolvedAt: new Date('2026-09-02T08:00:00.000Z'),
				resolvedByMemberId: 'm2',
				createdAt: AT,
			},
			{
				id: 'a2',
				content: 'Hallo',
				kind: 'note',
				status: 'open',
				authorMemberId: 'm1',
				imageUrl: null,
				pinnedAt: null,
				resolvedAt: null,
				resolvedByMemberId: null,
				createdAt: AT,
			},
		] as never,
		memberById,
	);
	const headers = getExportSectionHeaders('announcements');
	assert.deepEqual(headers.slice(6, 9), ['pinnedAt', 'resolvedAt', 'resolvedByName']);
	assert.deepEqual(
		rows.map((row) => [row.pinnedAt, row.resolvedAt, row.resolvedByName]),
		[
			['2026-09-01T08:00:00.000Z', '2026-09-02T08:00:00.000Z', 'Ben'],
			['', '', ''],
		],
	);
	assert.equal(
		toCsv(rows, headers, 'en', 'Europe/Berlin').split('\n')[1],
		'a1,Heizung,issue,resolved,Anna,,2026-09-01 10:00,2026-09-02 10:00,Ben,2026-03-30 12:30',
	);
});

test("CSV amounts carry the decimals of each row's currency", () => {
	const headers = ['amountCents', 'currency', 'splits'];
	const rows = [
		{ amountCents: 1200, currency: 'JPY', splits: [{ debtor: 'Ben', amountCents: 600 }] },
		{ amountCents: -5, currency: 'KWD', splits: [] },
		{ amountCents: 1250, currency: 'CHF', splits: [] },
	];
	assert.equal(
		toCsv(rows, headers, 'en', 'Europe/Berlin'),
		'\uFEFFamount,currency,splits\n1200,JPY,Ben: 600\n-0.005,KWD,\n12.50,CHF,',
	);
});
