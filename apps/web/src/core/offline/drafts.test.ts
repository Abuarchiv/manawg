import assert from 'node:assert/strict';
import test from 'node:test';
import { buildQueueEditHref, isEmptyModuleDraft } from './drafts';
import { buildQueueEditDraft } from './queue-edit-draft';

const action = (type: string, payload: Record<string, unknown>) =>
	({ id: `queued-${type}`, type, payload }) as never;

test('a queued absence opens in the Putzplan chore draft that the page reads', () => {
	const draft = buildQueueEditDraft(
		action('absence.create', {
			memberId: 'm1',
			startDate: '2026-10-01',
			endDate: '2026-10-03',
			reason: 'Urlaub',
		}),
		'Europe/Berlin',
	);
	assert.equal(draft?.module, 'chore');
	assert.equal(draft?.draft.queueEditId, 'queued-absence.create');
	assert.equal(draft?.draft.absenceStartDate, '2026-10-01');
	assert.equal(
		buildQueueEditHref('MTE8PZAT', 'chore', { openAbsencesPanel: true }),
		'/wg/MTE8PZAT/chores?panel=absences',
	);
});

test('queued updates offer no edit draft because no form can apply them', () => {
	assert.equal(
		buildQueueEditDraft(action('shopping.update', { name: 'Milch' }), 'Europe/Berlin'),
		null,
	);
	assert.equal(
		buildQueueEditDraft(
			action('expense.update', { description: 'Einkauf', amountCents: 100 }),
			'Europe/Berlin',
		),
		null,
	);
});

test('create drafts still route to their owning page', () => {
	assert.equal(
		buildQueueEditDraft(action('shopping.create', { name: 'Milch' }), 'Europe/Berlin')?.module,
		'shopping',
	);
	assert.equal(
		buildQueueEditDraft(
			action('expense.create', { description: 'x', amountCents: 100 }),
			'Europe/Berlin',
		)?.module,
		'expense',
	);
	assert.equal(buildQueueEditHref('MTE8PZAT', 'shopping'), '/wg/MTE8PZAT/shopping');
});

test('a queued recurring booking keeps its template link and expected due date', () => {
	const draft = buildQueueEditDraft(
		action('expense.create', {
			description: 'Miete',
			amountCents: 50000,
			paidByMemberId: 'm1',
			recurringExpenseId: 'rec-1',
			expectedRecurringNextDueAt: '2026-10-01T00:00:00.000Z',
		}),
		'Europe/Berlin',
	);
	assert.equal(draft?.module, 'expense');
	assert.equal(draft?.draft.recurringSourceId, 'rec-1');
	assert.equal(draft?.draft.recurringNextDueAt, '2026-10-01T00:00:00.000Z');
});

test('a plain queued expense carries no template link', () => {
	const draft = buildQueueEditDraft(
		action('expense.create', { description: 'Einkauf', amountCents: 100 }),
		'Europe/Berlin',
	);
	assert.equal(draft?.draft.recurringSourceId, undefined);
	assert.equal(draft?.draft.recurringNextDueAt, undefined);
});

test('a queued expense formats its amount and splits in the reader locale', () => {
	const queued = action('expense.create', {
		description: 'Einkauf',
		amountCents: 1250,
		splits: [{ debtorMemberId: 'm1', amountCents: 1250 }],
	});
	const german = buildQueueEditDraft(queued, 'Europe/Berlin');
	assert.equal(german?.draft.amountStr, '12,50');
	assert.deepEqual(german?.draft.manualSplits, { m1: '12,50' });
	const english = buildQueueEditDraft(queued, 'Europe/Berlin', 'en');
	assert.equal(english?.draft.amountStr, '12.50');
	assert.deepEqual(english?.draft.manualSplits, { m1: '12.50' });
});

test('an expense draft that only kept an older date counts as empty', () => {
	const untouched = {
		description: '',
		category: 'other',
		amountStr: '',
		occurredOn: '2000-01-01',
		participantIds: null,
	};
	assert.equal(isEmptyModuleDraft('expense', untouched, 'me'), true);
	assert.equal(isEmptyModuleDraft('expense', { ...untouched, amountStr: '12' }, 'me'), false);
	// The remembered category pre-selects the form and is no input of its own.
	const remembered = { ...untouched, category: 'groceries', lastCategory: 'groceries' };
	assert.equal(isEmptyModuleDraft('expense', remembered, 'me'), true);
	assert.equal(isEmptyModuleDraft('expense', { ...remembered, category: 'leisure' }, 'me'), false);
});

test('what an edit from the queue leaves behind is no chore draft', () => {
	const left = { title: '', queueEditId: null, queueEditType: 'absence.create' };
	assert.equal(isEmptyModuleDraft('chore', { ...left, openAbsencesPanel: true }, 'me'), true);
	assert.equal(isEmptyModuleDraft('chore', { ...left, queueEditId: 'q1' }, 'me'), false);
});

test('a queued chore keeps the first due day the member picked', () => {
	const draft = buildQueueEditDraft(
		action('chore.create', {
			title: 'Bad putzen',
			intervalDays: 1,
			recurrenceType: 'months',
			nextDueAt: '2026-12-01T11:00:00.000Z',
		}),
		'Europe/Berlin',
	);
	assert.equal(draft?.draft.firstDueDay, '2026-12-01');
	const automatic = buildQueueEditDraft(
		action('chore.create', {
			title: 'Bad putzen',
			nextDueAt: '2026-12-01T11:00:00.000Z',
			anchorAt: '2026-11-01T11:00:00.000Z',
		}),
		'Europe/Berlin',
	);
	assert.equal(automatic?.draft.firstDueDay, '');
	assert.equal(
		isEmptyModuleDraft(
			'chore',
			{
				title: '',
				intervalDays: 7,
				recurrenceType: 'days',
				assignedMemberId: '',
				firstDueDay: '',
				queueEditId: null,
			},
			'm1',
		),
		true,
	);
});
