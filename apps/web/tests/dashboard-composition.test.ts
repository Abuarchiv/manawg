import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

// Dashboard feed / agenda regressions: attribution, ordering, calendar-day overdue.

const schema = await import('../src/core/db/schema.ts');
mock.module('@/core/db', { namedExports: { ...schema, db: {} } });
mock.module('@/core/infra/observability', {
	namedExports: { captureException: () => undefined, logApiError: () => undefined },
});

const { buildDashboardActivity } = await import('../src/composition/dashboard-feed.ts');
const { buildDueChores } = await import('../src/composition/dashboard-data.ts');
const { buildActivityTimeline } = await import('../src/composition/activity.ts');

const members = new Map([
	['anna', { name: 'Anna' }],
	['ben', { name: 'Ben' }],
]);

test('a bought item is attributed to the buyer, not to whoever added it', () => {
	const bought = new Date('2026-09-02T10:00:00Z');
	const created = new Date('2026-08-01T10:00:00Z');
	const activity = buildDashboardActivity(
		{
			recentExpenses: [],
			recentShopping: [
				{
					id: 's1',
					name: 'Milch',
					addedByMemberId: 'anna',
					boughtByMemberId: 'ben',
					createdAt: created,
					boughtAt: bought,
				},
			],
			announcementRows: [],
			choreAudits: [],
		},
		members,
		'CODE',
	);
	assert.equal(activity[0]?.memberId, 'ben');
	assert.equal(activity[0]?.memberName, 'Ben');

	const timeline = buildActivityTimeline({
		members: [
			{ id: 'anna', name: 'Anna' },
			{ id: 'ben', name: 'Ben' },
		],
		expenses: [],
		shoppingItems: [
			{
				id: 's1',
				name: 'Milch',
				addedByMemberId: 'anna',
				boughtByMemberId: 'ben',
				createdAt: created.toISOString(),
				boughtAt: bought.toISOString(),
			},
		],
		announcements: [],
		choreCompletions: [],
		recurringExpenses: [],
		absences: [],
		auditEvents: [],
		limit: 10,
	} as never);
	assert.equal(timeline[0]?.memberId, 'ben');
});

test('a chore that was taken back is not told, one done again is', () => {
	const audit = (eventType: string, minute: number, entityId = 'c1') => ({
		memberId: 'anna',
		eventType,
		entityId,
		metadataJson: JSON.stringify({ title: `Bad ${minute}` }),
		createdAt: new Date(Date.UTC(2026, 8, 1, 10, minute)),
	});
	const told = (...choreAudits: ReturnType<typeof audit>[]) =>
		buildDashboardActivity(
			{ recentExpenses: [], recentShopping: [], announcementRows: [], choreAudits },
			members,
			'CODE',
		).map((item) => item.subject);
	const done = audit('chore.completed', 1);
	const back = audit('chore.completion_undone', 2);
	assert.deepEqual(told(back, done), []);
	assert.deepEqual(told(audit('chore.completed', 3), back, done), ['Bad 3']);
});

test('overdue follows the Berlin calendar day, not the instant', () => {
	// 2026-09-02 12:00 Berlin
	const now = new Date('2026-09-02T10:00:00Z');
	const row = (id: string, nextDueAt: string) => ({
		id,
		title: id,
		nextDueAt: new Date(nextDueAt),
		assignedMemberId: null,
	});
	const due = buildDueChores(
		[row('earlier-today', '2026-09-02T06:00:00Z'), row('yesterday', '2026-09-01T06:00:00Z')],
		new Map(),
		now,
		'Europe/Berlin',
	);
	assert.deepEqual(
		due.map((c) => [c.id, c.overdue]),
		[
			['yesterday', true],
			['earlier-today', false],
		],
	);
});

test('rename audit summary starts with the current name so the actor prefix is stripped', async () => {
	const { formatAuditActivityText } = await import('../src/composition/activity-audit.ts');
	assert.equal(
		formatAuditActivityText('Bea hat sich umbenannt (vorher Anna).', 'Bea'),
		'hat sich umbenannt (vorher Anna).',
	);
	// Written before a rename: the old name goes, the feed shows the current one in front.
	assert.equal(
		formatAuditActivityText('Anna Maria hat Brot gekauft.', 'Moritz'),
		'hat Brot gekauft.',
	);
	assert.equal(formatAuditActivityText('Miete wurde gebucht.', 'System'), 'Miete wurde gebucht.');
	// A booked template keeps its description, even when it contains "ist" or "hat".
	assert.equal(
		formatAuditActivityText(
			'WLAN ist inklusive wurde aus einer Fixkosten-Vorlage übernommen.',
			'Moritz',
		),
		'WLAN ist inklusive wurde aus einer Fixkosten-Vorlage übernommen.',
	);
});

test('old audit rows that still carry comment text render without a quote', async () => {
	const { auditDetail } = await import('../src/composition/activity-audit.ts');
	const metadata = JSON.stringify({ announcementId: 'a1', contentPreview: 'geheimer Text' });
	assert.equal(auditDetail(metadata), undefined);
});

test('a big shopping trip does not push a finished chore out of the news', () => {
	const at = (minute: number) => new Date(Date.UTC(2026, 8, 2, 10, minute));
	const activity = buildDashboardActivity(
		{
			recentExpenses: [],
			recentShopping: Array.from({ length: 24 }, (_, index) => ({
				id: `s${index}`,
				name: 'Milch',
				addedByMemberId: 'anna',
				boughtByMemberId: 'ben',
				createdAt: at(0),
				boughtAt: at(index + 1),
			})),
			announcementRows: [],
			choreAudits: [
				{
					entityId: 'c1',
					memberId: 'anna',
					eventType: 'chore.completed',
					metadataJson: JSON.stringify({ title: 'Bad putzen' }),
					createdAt: at(0),
				},
			],
		},
		members,
		'CODE',
	);
	assert.equal(activity.at(-1)?.text, 'Bad putzen');
});
