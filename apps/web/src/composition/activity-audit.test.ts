import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { LOCALES } from '@/shared/i18n/locale';

const schema = await import('@/core/db/schema');
mock.module('@/core/db', { namedExports: { ...schema, db: {} } });
mock.module('@/core/infra/observability', {
	namedExports: { captureException: () => undefined, logApiError: () => undefined },
});

const { auditActivitySentence, auditDetail, auditEntry, getAuditHref } = await import(
	'./activity-audit'
);
const { buildActivityTimeline } = await import('./activity');
const { serverRenderContext } = await import('@/core/i18n/render-context');

const NEW_ROW = {
	eventType: 'shopping.bought',
	summary: 'Anna hat Brot gekauft.',
	metadataJson: JSON.stringify({ name: 'Brot' }),
};
const LEGACY_ROW = {
	eventType: 'chore.completed',
	summary: 'Anna hat Bad erledigt.',
	metadataJson: JSON.stringify({ nextAssignedMemberId: 'm2' }),
};

test('a row with its parameters renders in the reader locale with the reader own verb form', () => {
	assert.deepEqual(
		auditActivitySentence(NEW_ROW, 'Anna', serverRenderContext('en', 'Europe/Berlin')),
		{
			text: 'bought Brot.',
		},
	);
	assert.deepEqual(
		auditActivitySentence(NEW_ROW, 'Anna', serverRenderContext('de', 'Europe/Berlin')),
		{
			text: 'hat Brot gekauft.',
			selfText: 'hast Brot gekauft.',
		},
	);
});

test('a row written before the parameters shows its stored German sentence in every locale', () => {
	for (const locale of LOCALES) {
		assert.deepEqual(
			auditActivitySentence(LEGACY_ROW, 'Anna', serverRenderContext(locale, 'Europe/Berlin')),
			{
				text: 'hat Bad erledigt.',
				selfText: 'hast Bad erledigt.',
			},
		);
	}
});

test('passive sentences and calls without a translator keep the stored summary', () => {
	const passive = {
		eventType: 'recurring.charged',
		summary: 'Fixkosten-Buchung Miete wurde automatisch eingetragen.',
		metadataJson: JSON.stringify({ description: 'Miete' }),
	};
	assert.deepEqual(
		auditActivitySentence(passive, 'System', serverRenderContext('en', 'Europe/Berlin')),
		{
			text: 'Miete was added automatically from fixed costs.',
		},
	);
	assert.deepEqual(auditActivitySentence(NEW_ROW, 'Anna'), {
		text: 'hat Brot gekauft.',
		selfText: 'hast Brot gekauft.',
	});
});

test('an automatic pause shows only the template name as its detail', () => {
	const row = {
		eventType: 'recurring.auto_paused',
		summary: 'Fixkosten-Vorlage Miete wurde automatisch pausiert.',
		metadataJson: JSON.stringify({ description: 'Miete' }),
	};
	assert.deepEqual(
		auditActivitySentence(row, 'System', serverRenderContext('en', 'Europe/Berlin')),
		{
			text: 'Fixed-cost template Miete was paused automatically.',
		},
	);
	assert.equal(auditDetail(row.metadataJson, serverRenderContext('en', 'Europe/Berlin')), 'Miete');
});

test('the timeline renders audit rows, system rows and details per locale', () => {
	const input = {
		members: [{ id: 'm1', name: 'Anna' }],
		expenses: [],
		shoppingItems: [],
		announcements: [],
		choreCompletions: [],
		auditEvents: [
			{
				id: 'a1',
				memberId: 'm1',
				...NEW_ROW,
				metadataJson: JSON.stringify({ name: 'Brot', hasImage: true }),
				createdAt: '2026-10-01T10:00:00.000Z',
			},
			{
				id: 'a2',
				memberId: null,
				eventType: 'recurring.advanced',
				summary: 'Miete wurde aus einer Fixkosten-Vorlage übernommen.',
				metadataJson: JSON.stringify({
					description: 'Miete',
					nextDueAt: '2026-11-01T00:00:00.000Z',
				}),
				createdAt: '2026-10-01T09:00:00.000Z',
			},
		],
	};
	const [german, system] = buildActivityTimeline(input, serverRenderContext('de', 'Europe/Berlin'));
	assert.equal(german?.text, 'hat Brot gekauft.');
	assert.equal(german?.selfText, 'hast Brot gekauft.');
	assert.equal(german?.detail, 'mit Bild');
	assert.equal(system?.memberName, 'System');
	const [english, englishSystem] = buildActivityTimeline(
		input,
		serverRenderContext('en', 'Europe/Berlin'),
	);
	assert.equal(english?.text, 'bought Brot.');
	assert.equal(english?.selfText, undefined);
	assert.equal(english?.detail, 'with image');
	assert.equal(englishSystem?.text, 'Miete was taken from a fixed-cost template.');
	assert.equal(englishSystem?.detail, 'Miete · next due 1\u00a0Nov');
});

test('the split count detail pluralises in German', () => {
	const de = serverRenderContext('de', 'Europe/Berlin');
	assert.equal(auditDetail(JSON.stringify({ splitCount: 1 }), de), 'aufgeteilt auf 1 Person');
	assert.equal(auditDetail(JSON.stringify({ splitCount: 3 }), de), 'aufgeteilt auf 3 Personen');
});

test('an edit says whether it changed the status or the price', () => {
	const change = (eventType: string, metadata: object) =>
		auditEntry({ eventType, metadataJson: JSON.stringify(metadata) }).change;
	assert.equal(change('announcement.updated', { status: 'open' }), 'edited');
	assert.equal(
		change('announcement.updated', { status: 'resolved', statusChanged: true }),
		'resolved',
	);
	assert.equal(change('announcement.updated', { status: 'open', statusChanged: true }), 'reopened');
	const price = { amountCents: 5000, previousAmountCents: 4000 };
	assert.equal(change('expense.updated', price), 'repriced');
	assert.equal(change('expense.updated', { ...price, previousAmountCents: 5000 }), 'edited');
	assert.equal(change('wg.updated', {}), undefined);
});

test('an entry keeps the old price and how much was taken out', () => {
	const entry = (eventType: string, metadata: object) =>
		auditEntry({ eventType, metadataJson: JSON.stringify(metadata) });
	assert.equal(
		entry('expense.updated', { amountCents: 5000, previousAmountCents: 4000 }).previousAmountCents,
		4000,
	);
	const consumed = { name: 'Klopapier', unit: 'roll', appliedDelta: -2 };
	assert.deepEqual(entry('inventory.consumed', consumed).used, { quantity: 2, unit: 'roll' });
	assert.equal(entry('inventory.consumed', { name: 'Klopapier' }).used, undefined);
});

test('a fixed cost links to itself, never to a new expense', () => {
	const row = { entityType: 'recurring_expense', entityId: 'rent' };
	for (const eventType of ['recurring.updated', 'recurring.deleted'])
		assert.equal(getAuditHref({ ...row, eventType }), '/recurring?highlight=rent');
});
