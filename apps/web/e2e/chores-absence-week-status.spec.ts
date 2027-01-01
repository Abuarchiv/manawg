// Chores: absence cache and week status.
// Why: Cache and retry paths must not resurrect removed state.

import { expect, type Page, test } from '@playwright/test';
import { buildDraftKey } from '../src/core/offline/drafts';
import { buildQueueEditDraft } from '../src/core/offline/queue-edit-draft';
import { queuedActionCount } from './support/expense-idempotency';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

const absencesRow = (page: Page) =>
	page.getByRole('button', { name: 'Abwesenheiten', exact: true });

/** The list of absences lives in a sheet behind the row below the plan. */
async function openAbsences(page: Page) {
	await absencesRow(page).click();
	const sheet = page.getByRole('dialog', { name: 'Abwesenheiten' });
	await expect(sheet).toBeVisible();
	return sheet;
}

test.describe('chore absence cache', () => {
	skipUnlessFixtures();

	test('a removed absence stays removed when a chore completion updates the cache', async ({
		page,
	}) => {
		const shareCode = FIXTURE_WG.shareCode;
		const memberId = FIXTURE_WG.memberId;
		const absence = {
			id: 'absence-holiday',
			memberId,
			memberName: 'Alex',
			startDate: '2026-01-01T00:00:00.000Z',
			endDate: '2099-12-31T00:00:00.000Z',
			reason: 'Urlaub',
		};
		let absences = [absence];
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({
				json: {
					chores: [
						{
							id: 'chore-bath',
							title: 'Bad putzen',
							intervalDays: 7,
							recurrenceType: 'days',
							nextDueAt: new Date().toISOString(),
							assignedMemberId: memberId,
							lastCompletedAt: null,
							lastCompletedByName: null,
							openGapCountForAssignee: 0,
						},
					],
					monthCompletions: {},
				},
			}),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({ json: { absences } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences/${absence.id}`, (route) => {
			absences = [];
			return route.fulfill({ json: {} });
		});
		await page.route(`**/api/wg/${shareCode}/chores/chore-bath/complete`, (route) =>
			route.fulfill({ status: 503, json: { error: 'server_error' } }),
		);

		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);
		const sheet = await openAbsences(page);
		const absenceRow = page.locator(`#absence-${absence.id}`);
		await absenceRow.getByRole('button', { name: /entfernen$/ }).click();
		await absenceRow.getByRole('button', { name: /^Wirklich entfernen\?/ }).click();
		await expect(absenceRow).toHaveCount(0);
		await sheet.getByRole('button', { name: 'Schließen' }).click();
		await expect(absencesRow(page)).toHaveAccessibleDescription('');

		await page.getByRole('button', { name: 'Als erledigt markieren: Bad putzen' }).click();
		await expect(
			page.getByText('Die Erledigung konnte nicht gespeichert werden').first(),
		).toBeVisible();
		await expect(absencesRow(page)).toHaveAccessibleDescription('');
		await absencesRow(page).click();
		await expect(sheet.getByText('Niemand ist weg')).toBeVisible();
	});

	test('cancelling the change of an unsent absence keeps it beside the next one', async ({
		page,
	}) => {
		const { shareCode, memberId } = FIXTURE_WG;
		const chore = {
			id: 'chore-bath',
			title: 'Bad putzen',
			intervalDays: 7,
			recurrenceType: 'days',
			nextDueAt: new Date().toISOString(),
			assignedMemberId: null,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
		};
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({ json: { chores: [chore], monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { absences: [] } })
				: route.abort(),
		);
		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);
		await openAbsences(page);
		// Its name changes with what it shows.
		const sheet = page.getByRole('dialog');
		const add = sheet.getByRole('button', { name: 'Abwesenheit eintragen' });
		const save = async (reason: string) => {
			await sheet.getByPlaceholder(/^Grund/).fill(reason);
			await sheet.getByRole('button', { name: 'Abwesenheit speichern' }).click();
			await expect(add).toBeVisible();
		};
		await add.click();
		await save('Urlaub');
		expect(await queuedActionCount(page, 'absence.create')).toBe(1);

		// What "Edit" in the list of unsent entries leaves for the plan.
		const queue = await page.evaluate(() => localStorage.getItem('manawg:offline-actions') ?? '[]');
		const [queued] = JSON.parse(queue);
		// `setupMember` empties the queue on every load.
		await page.addInitScript((saved) => {
			localStorage.setItem('manawg:offline-actions', saved);
		}, queue);
		await page.evaluate(([key, draft]) => localStorage.setItem(key, draft), [
			buildDraftKey(shareCode, memberId, 'chore'),
			JSON.stringify(buildQueueEditDraft(queued, 'Europe/Berlin')?.draft),
		] as const);
		await page.goto(`/wg/${shareCode}/chores?panel=absences`);
		await expect(sheet.getByPlaceholder(/^Grund/)).toHaveValue('Urlaub');
		// Opening the page tried to send it. It may be stored now, so the change stays in the form.
		await expect
			.poll(() => page.evaluate(() => localStorage.getItem('manawg:offline-actions')))
			.toContain('lastAttemptAt');
		await sheet.getByPlaceholder(/^Grund/).fill('Urlaub am Meer');
		await sheet.getByRole('button', { name: 'Abwesenheit speichern' }).click();
		await expect(sheet.getByText(/vielleicht schon gespeichert/)).toBeVisible();
		await expect(sheet.getByPlaceholder(/^Grund/)).toHaveValue('Urlaub am Meer');
		expect(await queuedActionCount(page, 'absence.create')).toBe(1);
		await sheet.getByRole('button', { name: 'Abbrechen' }).click();
		await add.click();
		await save('Messe');
		expect(await queuedActionCount(page, 'absence.create')).toBe(2);
	});

	test('an armed absence removal can be cancelled without deleting it', async ({ page }) => {
		const shareCode = FIXTURE_WG.shareCode;
		const memberId = FIXTURE_WG.memberId;
		const absence = {
			id: 'absence-holiday',
			memberId,
			memberName: 'Alex',
			startDate: '2026-01-01T00:00:00.000Z',
			endDate: '2099-12-31T00:00:00.000Z',
			reason: 'Urlaub',
		};
		let deleteCalls = 0;
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({ json: { chores: [], monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({ json: { absences: [absence] } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences/${absence.id}`, (route) => {
			deleteCalls += 1;
			return route.fulfill({ json: {} });
		});

		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);
		await openAbsences(page);
		const absenceRow = page.locator(`#absence-${absence.id}`);
		await absenceRow.getByRole('button', { name: /entfernen$/ }).click();
		await expect(absenceRow.getByRole('button', { name: /^Wirklich entfernen\?/ })).toBeVisible();
		await absenceRow.getByRole('button', { name: /abbrechen$/ }).click();

		await expect(absenceRow.getByRole('button', { name: /^Wirklich entfernen\?/ })).toHaveCount(0);
		await expect(absenceRow).toBeVisible();
		expect(deleteCalls).toBe(0);
	});

	test('a tap on an absence changes it, and a refused change keeps what was typed', async ({
		page,
	}) => {
		const shareCode = FIXTURE_WG.shareCode;
		let absence = {
			id: 'absence-holiday',
			memberId: FIXTURE_WG.memberId,
			memberName: 'Alex',
			startDate: '2026-01-01T00:00:00.000Z',
			endDate: '2099-12-31T00:00:00.000Z',
			reason: 'Urlaub',
		};
		const sent: unknown[] = [];
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({ json: { chores: [], monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({ json: { absences: [absence] } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences/${absence.id}`, (route) => {
			expect(route.request().method()).toBe('PATCH');
			const body = route.request().postDataJSON();
			sent.push(body);
			if (sent.length === 1)
				return route.fulfill({ status: 409, json: { error: 'absence_overlaps_existing' } });
			absence = { ...absence, ...body };
			return route.fulfill({ json: { absence } });
		});

		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);
		await openAbsences(page);
		const row = page.locator(`#absence-${absence.id}`);
		await row.getByRole('button', { name: /^Abwesenheit von Alex ändern/ }).click();
		const sheet = page.getByRole('dialog', { name: 'Abwesenheit ändern' });
		const reason = sheet.getByPlaceholder(/^Grund/);
		await expect(reason).toHaveValue('Urlaub');
		await reason.fill('Zu Hause');
		const save = sheet.getByRole('button', { name: 'Abwesenheit speichern' });
		await save.click();
		await expect(sheet.getByRole('alert')).toBeVisible();
		await expect(reason).toHaveValue('Zu Hause');
		await save.click();

		await expect(row).toContainText('Zu Hause');
		expect(sent).toHaveLength(2);
		expect(sent[1]).toEqual({
			startDate: '2025-12-31T23:00:00.000Z',
			endDate: '2099-12-31T22:59:59.999Z',
			reason: 'Zu Hause',
		});
	});

	test('the plan, the absences and the month are headings in the page outline', async ({
		page,
	}) => {
		const shareCode = FIXTURE_WG.shareCode;
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({
				json: {
					chores: [
						{
							id: 'chore-bath',
							title: 'Bad putzen',
							intervalDays: 7,
							recurrenceType: 'days',
							nextDueAt: new Date().toISOString(),
							assignedMemberId: FIXTURE_WG.memberId,
							lastCompletedAt: null,
							lastCompletedByName: null,
							openGapCountForAssignee: 0,
						},
					],
					monthCompletions: {},
				},
			}),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({
				json: {
					absences: [
						{
							id: 'absence-holiday',
							memberId: FIXTURE_WG.memberId,
							memberName: 'Alex',
							startDate: '2026-01-01T00:00:00.000Z',
							endDate: '2099-12-31T00:00:00.000Z',
							reason: null,
						},
					],
				},
			}),
		);
		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);

		for (const name of ['Heute', /^Abwesenheiten/, /^Verteilung/]) {
			await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
		}
	});

	test('an absence removal stays pending until the server answers and is retryable after a failure', async ({
		page,
	}) => {
		const shareCode = FIXTURE_WG.shareCode;
		const absence = {
			id: 'absence-holiday',
			memberId: FIXTURE_WG.memberId,
			memberName: 'Alex',
			startDate: '2026-01-01T00:00:00.000Z',
			endDate: '2099-12-31T00:00:00.000Z',
			reason: 'Urlaub',
		};
		let deleteCalls = 0;
		let releaseFirstDelete: () => void = () => {};
		const firstDeleteGate = new Promise<void>((resolve) => {
			releaseFirstDelete = resolve;
		});
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({ json: { chores: [], monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({ json: { absences: deleteCalls > 1 ? [] : [absence] } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences/${absence.id}`, async (route) => {
			deleteCalls += 1;
			if (deleteCalls === 1) {
				await firstDeleteGate;
				return route.fulfill({ status: 500, json: { error: 'server_error' } });
			}
			return route.fulfill({ json: {} });
		});

		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);
		await openAbsences(page);
		const absenceRow = page.locator(`#absence-${absence.id}`);
		const remove = absenceRow.getByRole('button', { name: /entfernen/ });
		await remove.click();
		await remove.click();
		await expect(remove).toBeDisabled();
		releaseFirstDelete();

		await expect(page.getByText('Abwesenheit konnte nicht entfernt werden.')).toBeVisible();
		await expect(remove).toBeEnabled();
		expect(deleteCalls).toBe(1);
		await remove.click();
		await remove.click();
		await expect(absenceRow).toHaveCount(0);
		expect(deleteCalls).toBe(2);
	});

	test('a flatmate can remove only their own absence and a 403 names the reason', async ({
		page,
	}) => {
		const shareCode = FIXTURE_WG.shareCode;
		const base = `**/api/wg/${shareCode}`;
		const absence = (id: string, memberId: string, memberName: string) => ({
			id,
			memberId,
			memberName,
			startDate: '2026-01-01T00:00:00.000Z',
			endDate: '2099-12-31T00:00:00.000Z',
			reason: null,
		});
		const own = absence('absence-own', FIXTURE_WG.memberId, FIXTURE_WG.memberName);
		const foreign = absence('absence-foreign', 'anna', 'Anna');
		await setupMember(page);
		await page.route(`${base}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, color: null, active: true },
						{ id: 'anna', name: 'Anna', color: null, active: true },
					],
					viewerIsAdmin: false,
				},
			}),
		);
		await page.route(`${base}/chores`, (route) =>
			route.fulfill({ json: { chores: [], monthCompletions: {} } }),
		);
		await page.route(`${base}/absences`, (route) =>
			route.fulfill({ json: { absences: [own, foreign] } }),
		);
		await page.route(`${base}/absences/${own.id}`, (route) =>
			route.fulfill({ status: 403, json: { error: 'not_owner' } }),
		);

		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);
		await openAbsences(page);
		const foreignRow = page.locator(`#absence-${foreign.id}`);
		await expect(foreignRow).toBeVisible();
		await expect(foreignRow.getByRole('button')).toHaveCount(0);

		const ownRow = page.locator(`#absence-${own.id}`);
		await ownRow.getByRole('button', { name: /entfernen$/ }).click();
		await ownRow.getByRole('button', { name: /^Wirklich entfernen\?/ }).click();
		await expect(
			page.getByText(
				'Nur die Person selbst oder ein Admin der WG kann diese Abwesenheit entfernen.',
			),
		).toBeVisible();
	});
});

test.describe('week status', () => {
	const BASE = `/api/wg/${FIXTURE_WG.shareCode}`;

	test('does not claim chores stayed visible when they also failed to load', async ({ page }) => {
		await setupMember(page);
		await page.route(`**${BASE}/dashboard`, (route) =>
			route.fulfill({ status: 500, json: { error: 'temporarily_unavailable' } }),
		);
		await page.route(`**${BASE}/events**`, (route) =>
			route.fulfill({ status: 500, json: { error: 'temporarily_unavailable' } }),
		);
		await mockUnreadCount(page, BASE);
		await page.route(`**${BASE}/activity`, (route) =>
			route.fulfill({ status: 200, json: { items: [], reminders: [] } }),
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);

		await expect(page.getByRole('main').getByRole('alert')).toContainText(
			'Die Startseite konnte nicht geladen werden',
		);
		await expect(
			page.getByText('Putzplan-Aufgaben bleiben sichtbar', { exact: false }),
		).toHaveCount(0);
	});
});
