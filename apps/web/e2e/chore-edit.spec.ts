// Editing an existing chore from the menu of its sheet.

import { expect, type Page, test } from '@playwright/test';
import { berlinDayKey } from '../src/core/utils/berlin-day';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	openFromCreateMenu,
	reportDataChangedOnEveryPoll,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

/** Row, sheet, menu, form: the way to the edit form of a chore. */
async function openEditForm(page: Page, chore: { id: string; title: string }) {
	await page.locator(`#chore-${chore.id}`).getByRole('button').first().click();
	await page.getByRole('button', { name: `Weitere Aktionen: ${chore.title}` }).click();
	await page.getByRole('menuitem', { name: 'Bearbeiten' }).click();
	const form = page.getByRole('dialog', { name: 'Aufgabe bearbeiten' });
	await expect(form).toBeVisible();
	// The sheet that made way takes its time to go and must not pull the focus back to the page.
	await expect(page.locator('[data-slot="drawer-popup"]')).toHaveCount(1);
	await expect(form.and(page.locator(':focus, :has(:focus)'))).toBeVisible();
	return form;
}

test.describe('chore edit', () => {
	skipUnlessFixtures();

	test('an edit after completion uses the confirmed version while the refresh is pending', async ({
		page,
	}) => {
		const shareCode = FIXTURE_WG.shareCode;
		const row = {
			id: 'complete-then-edit',
			title: 'Bad putzen',
			intervalDays: 7,
			recurrenceType: 'days',
			nextDueAt: new Date().toISOString(),
			assignedMemberId: FIXTURE_WG.memberId,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
			updatedAt: '2026-10-01T08:00:00.000Z',
		};
		const next = {
			...row,
			title: 'Bad gemeinsam putzen',
			intervalDays: 14,
			nextDueAt: new Date(Date.now() + 14 * 86_400_000).toISOString(),
			updatedAt: '2026-10-01T09:00:00.000Z',
		};
		let completed = false;
		let patchBody: Record<string, unknown> | null = null;
		let releaseRefresh: () => void = () => {};
		let refreshStarted: () => void = () => {};
		const refreshGate = new Promise<void>((resolve) => {
			releaseRefresh = resolve;
		});
		const refreshing = new Promise<void>((resolve) => {
			refreshStarted = resolve;
		});
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, color: null, active: true },
					],
					viewerIsAdmin: true,
				},
			}),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({ json: { absences: [] } }),
		);
		await page.route(`**/api/wg/${shareCode}/chores`, async (route) => {
			if (completed) {
				refreshStarted();
				await refreshGate;
			}
			return route.fulfill({ json: { chores: [completed ? next : row], monthCompletions: {} } });
		});
		await page.route(`**/api/wg/${shareCode}/chores/${row.id}/complete`, (route) => {
			completed = true;
			return route.fulfill({ json: { chore: next } });
		});
		await page.route(`**/api/wg/${shareCode}/chores/${row.id}`, (route) => {
			patchBody = route.request().postDataJSON();
			return patchBody?.expectedUpdatedAt === next.updatedAt
				? route.fulfill({ json: { chore: { ...next, title: 'Bad gründlich putzen' } } })
				: route.fulfill({ status: 409, json: { error: 'chore_changed' } });
		});
		await mockUnreadCount(page, `/api/wg/${shareCode}`);
		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);
		try {
			await page.getByRole('button', { name: 'Als erledigt markieren: Bad putzen' }).click();
			await refreshing;
			await expect(page.locator(`#chore-${row.id}`)).toContainText(next.title);
			const form = await openEditForm(page, next);
			await expect(form.getByLabel('Aufgabe', { exact: true })).toHaveValue(next.title);
			await expect(form.getByLabel('Rhythmus')).toHaveValue('days:14');
			await form.getByLabel('Aufgabe', { exact: true }).fill('Bad gründlich putzen');
			await form.getByRole('button', { name: 'Änderungen speichern' }).click();
			await expect
				.poll(() => patchBody)
				.toEqual({ title: 'Bad gründlich putzen', expectedUpdatedAt: next.updatedAt });
		} finally {
			releaseRefresh();
		}
	});

	test('sends only the changed fields with the listed version', async ({ page }) => {
		const shareCode = FIXTURE_WG.shareCode;
		const viewer = { id: FIXTURE_WG.memberId, name: 'Abu', color: null, active: true };
		const row = {
			id: 'edit-me',
			title: 'Aufgabe edit-me',
			intervalDays: 7,
			recurrenceType: 'days',
			nextDueAt: new Date(Date.now() + 3_600_000).toISOString(),
			assignedMemberId: viewer.id,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
			updatedAt: '2026-10-01T08:00:00.123Z',
		};
		let patchBody: unknown = null;
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/members`, (route) =>
			route.fulfill({ json: { members: [viewer], viewerIsAdmin: false } }),
		);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({ json: { chores: [row], monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({ json: { absences: [] } }),
		);
		await page.route(`**/api/wg/${shareCode}/chores/edit-me`, (route) => {
			if (route.request().method() !== 'PATCH') return route.fallback();
			patchBody = route.request().postDataJSON();
			return route.fulfill({ json: { chore: { ...row, title: 'Bad gründlich putzen' } } });
		});
		await mockUnreadCount(page, `/api/wg/${shareCode}`);
		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);

		const form = await openEditForm(page, row);
		await form.getByLabel('Aufgabe', { exact: true }).fill('Bad gründlich putzen');
		await form.getByRole('button', { name: 'Änderungen speichern' }).click();

		await expect
			.poll(() => patchBody)
			.toEqual({ title: 'Bad gründlich putzen', expectedUpdatedAt: row.updatedAt });
	});

	test('an edit keeps the version the drawer opened on when a refresh lands meanwhile', async ({
		page,
	}) => {
		const shareCode = FIXTURE_WG.shareCode;
		const viewer = { id: FIXTURE_WG.memberId, name: 'Abu', color: null, active: true };
		const other = { id: 'member-other', name: 'Mara', color: null, active: true };
		const v1 = {
			id: 'edit-base',
			title: 'Muell',
			intervalDays: 7,
			recurrenceType: 'days',
			nextDueAt: new Date(Date.now() + 3_600_000).toISOString(),
			assignedMemberId: viewer.id,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
			updatedAt: '2026-10-01T08:00:00.000Z',
		};
		const v2 = { ...v1, title: 'Restmuell', updatedAt: '2026-10-01T09:00:00.000Z' };
		let served = v1;
		let patchBody: Record<string, unknown> | null = null;
		await page.clock.install();
		await setupMember(page);
		await reportDataChangedOnEveryPoll(page, `/api/wg/${shareCode}`);
		await page.route(`**/api/wg/${shareCode}/members`, (route) =>
			route.fulfill({ json: { members: [viewer, other], viewerIsAdmin: false } }),
		);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({ json: { chores: [served], monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({ json: { absences: [] } }),
		);
		await page.route(`**/api/wg/${shareCode}/chores/${v1.id}`, (route) => {
			if (route.request().method() !== 'PATCH') return route.fallback();
			patchBody = route.request().postDataJSON();
			return route.fulfill({ status: 409, json: { error: 'chore_changed' } });
		});
		await mockUnreadCount(page, `/api/wg/${shareCode}`);
		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);

		const form = await openEditForm(page, v1);
		served = v2;
		await page.clock.fastForward(31_000);
		await expect(page.getByText('Restmuell').first()).toBeVisible();
		await expect(form.getByLabel('Aufgabe', { exact: true })).toHaveValue('Muell');
		// The radio button itself is visually hidden; the face with the name is what people tap.
		await form.getByText(other.name, { exact: true }).click();
		await expect(form.getByRole('radio', { name: other.name })).toBeChecked();
		await form.getByRole('button', { name: 'Änderungen speichern' }).click();

		await expect
			.poll(() => patchBody)
			.toEqual({ assignedMemberId: other.id, expectedUpdatedAt: v1.updatedAt });
		await expect(page.getByText(/wurde inzwischen geändert/).first()).toBeVisible();
	});

	test('a second save after a conflict carries the reloaded version and keeps the typed title', async ({
		page,
	}) => {
		const shareCode = FIXTURE_WG.shareCode;
		const viewer = { id: FIXTURE_WG.memberId, name: 'Abu', color: null, active: true };
		const v1 = {
			id: 'edit-rebase',
			title: 'Muell',
			intervalDays: 7,
			recurrenceType: 'days',
			nextDueAt: new Date(Date.now() + 3_600_000).toISOString(),
			assignedMemberId: viewer.id as string,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
			updatedAt: '2026-10-01T08:00:00.000Z',
		};
		const v2 = { ...v1, intervalDays: 14, updatedAt: '2026-10-01T09:00:00.000Z' };
		let served = v1;
		const patchBodies: Record<string, unknown>[] = [];
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/members`, (route) =>
			route.fulfill({ json: { members: [viewer], viewerIsAdmin: false } }),
		);
		await page.route(`**/api/wg/${shareCode}/chores`, (route) =>
			route.fulfill({ json: { chores: [served], monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${shareCode}/absences`, (route) =>
			route.fulfill({ json: { absences: [] } }),
		);
		await page.route(`**/api/wg/${shareCode}/chores/${v1.id}`, (route) => {
			if (route.request().method() !== 'PATCH') return route.fallback();
			const body = route.request().postDataJSON();
			patchBodies.push(body);
			if (patchBodies.length === 1) {
				served = v2;
				return route.fulfill({ status: 409, json: { error: 'chore_changed' } });
			}
			return route.fulfill({ json: { chore: { ...v2, title: 'Restmuell' } } });
		});
		await mockUnreadCount(page, `/api/wg/${shareCode}`);
		await navigateToFeature(page, `/wg/${shareCode}/chores`);
		await dismissOnboarding(page);

		const form = await openEditForm(page, v1);
		const title = form.getByLabel('Aufgabe', { exact: true });
		const save = form.getByRole('button', { name: 'Änderungen speichern' });
		await title.fill('Restmuell');
		await save.click();
		await expect(page.getByText(/Eingaben bleiben/).first()).toBeVisible();
		await expect(title).toHaveValue('Restmuell');
		await expect(form.getByLabel('Rhythmus')).toHaveValue('days:14');

		await save.click();
		await expect
			.poll(() => patchBodies[1])
			.toEqual({ title: 'Restmuell', expectedUpdatedAt: v2.updatedAt });
		await expect(form).toBeHidden();
	});
});

test.describe('chore submission feedback', () => {
	skipUnlessFixtures();

	for (const kind of ['task', 'absence'] as const) {
		test(`${kind} exposes its saving state until a failed request can be retried`, async ({
			page,
		}) => {
			await setupMember(page);
			const response = Promise.withResolvers<void>();
			const endpoint = kind === 'task' ? 'chores' : 'absences';
			await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/${endpoint}`, async (route) => {
				if (route.request().method() !== 'POST') return route.fallback();
				await response.promise;
				await route.fulfill({ status: 503, json: { error: 'unexpected_error' } });
			});
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chores`);
			await dismissOnboarding(page);

			if (kind === 'task') {
				await openFromCreateMenu(page, 'Aufgabe');
				await page.getByLabel('Aufgabe', { exact: true }).fill('Bad putzen');
			} else {
				await page.getByRole('button', { name: 'Abwesenheiten', exact: true }).click();
				await page.getByRole('button', { name: 'Abwesenheit eintragen' }).click();
				const day = berlinDayKey(new Date());
				await page.getByLabel('Von', { exact: true }).fill(day);
				await page.getByLabel('Bis', { exact: true }).fill(day);
			}

			const save = page.getByRole('button', {
				name: kind === 'task' ? 'Aufgabe speichern' : 'Abwesenheit speichern',
				exact: true,
			});
			try {
				await save.click();
				const saving = page.getByRole('button', { name: 'Speichert…', exact: true });
				await expect(saving).toBeDisabled();
				await expect(saving).toHaveAttribute('aria-busy', 'true');
			} finally {
				response.resolve();
			}
			await expect(save).toBeEnabled();
			await expect(save).toHaveAttribute('aria-busy', 'false');
		});
	}
});
