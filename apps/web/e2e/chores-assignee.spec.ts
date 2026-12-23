// Chores: next assignee and fairness rotation.
// Why: Fair rotation and Berlin calendar-day maths regress silently without explicit cases.

import { expect, type Locator, type Page, test } from '@playwright/test';
import { buildDraftKey } from '../src/core/offline/drafts';
import { chooseNextAvailableMember } from '../src/features/chores/chore-fairness';
import { EXPECTED_MEMBER_ID_HEADER } from '../src/shared/lib/member-header';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('chore next assignee', () => {
	skipUnlessFixtures();

	const SHARE_CODE = FIXTURE_WG.shareCode;
	const CURRENT_MEMBER = FIXTURE_WG.memberId;

	type FixtureMember = { id: string; name: string; color: string | null; active: boolean };
	type FixtureAbsence = {
		id: string;
		memberId: string;
		memberName: string;
		startDate: string;
		endDate: string;
		reason: string;
	};

	function chore(id: string, assignedMemberId: string) {
		return {
			id,
			title: `Aufgabe ${id}`,
			intervalDays: 7,
			recurrenceType: 'days',
			nextDueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
			assignedMemberId,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
		};
	}

	function absence(member: FixtureMember): FixtureAbsence {
		return {
			id: `absence-${member.id}`,
			memberId: member.id,
			memberName: member.name,
			startDate: new Date(Date.now() - 86_400_000).toISOString(),
			// Rotation checks absences on the next due day (one interval ahead), so
			// the absence must cover the whole next round, not just today.
			endDate: new Date(Date.now() + 9 * 86_400_000).toISOString(),
			reason: 'Urlaub',
		};
	}

	async function openChores(
		page: Page,
		members: FixtureMember[],
		chores: ReturnType<typeof chore>[],
		absences: FixtureAbsence[],
		viewerIsAdmin = false,
	) {
		await setupMember(page);
		const memberHeaders: Array<string | undefined> = [];
		await page.route(`**/api/wg/${SHARE_CODE}/members`, (route) => {
			memberHeaders.push(route.request().headers()[EXPECTED_MEMBER_ID_HEADER]);
			return route.fulfill({ json: { members, viewerIsAdmin } });
		});
		await page.route(`**/api/wg/${SHARE_CODE}/chores`, (route) =>
			route.fulfill({ json: { chores, monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${SHARE_CODE}/absences`, (route) =>
			route.fulfill({ json: { absences } }),
		);
		await mockUnreadCount(page, `/api/wg/${SHARE_CODE}`);
		await navigateToFeature(page, `/wg/${SHARE_CODE}/chores`);
		await dismissOnboarding(page);
		await expect.poll(() => memberHeaders.length, { timeout: 15_000 }).toBeGreaterThanOrEqual(1);
		expect(memberHeaders.every((memberId) => memberId === CURRENT_MEMBER)).toBe(true);
	}

	/** A tap on the row opens everything about the chore. */
	async function openSheet(page: Page, id: string, title: string): Promise<Locator> {
		await page.locator(`#chore-${id}`).getByRole('button').first().click();
		const sheet = page.getByRole('dialog', { name: title });
		await expect(sheet).toBeVisible();
		return sheet;
	}

	/** The value next to a label of the sheet. */
	const detail = (sheet: Locator, label: string) =>
		sheet.getByText(label, { exact: true }).locator('+ *');

	/** The form for a new absence, opened from the list of absences. */
	async function openAbsenceForm(page: Page): Promise<Locator> {
		await page.getByRole('button', { name: 'Abwesenheiten', exact: true }).click();
		await page.getByRole('button', { name: 'Abwesenheit eintragen' }).click();
		const form = page.getByRole('dialog', { name: 'Abwesenheit eintragen' });
		await expect(form).toBeVisible();
		return form;
	}

	async function expectNoOverflow(container: Locator) {
		const hasOverflow = await container.evaluate(
			(element) =>
				element.scrollHeight > element.clientHeight + 1 ||
				element.scrollWidth > element.clientWidth + 1,
		);
		expect(hasOverflow).toBe(false);
	}

	test('keeps chore action buttons readable and reachable at phone widths and enlarged text', async ({
		page,
	}) => {
		test.setTimeout(60_000);
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const flatmate: FixtureMember = {
			id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
			name: 'Mina',
			color: null,
			active: true,
		};
		const title = 'Spülmaschinenreinigung mit Entkalkung und gründlicher Küchenhygiene';
		// Taking over is only offered on other members' chores.
		const rows = [{ ...chore('actions-zoom', flatmate.id), title }];

		await openChores(page, [viewer, flatmate], rows, []);

		const opener = page.locator('#chore-actions-zoom').getByRole('button').first();
		const sheet = page.getByRole('dialog', { name: title });
		const actions = ['Übernehmen', 'Überspringen', 'Als erledigt markieren'].map((name) =>
			sheet.getByRole('button', { name, exact: true }),
		);
		const close = sheet.getByRole('button', { name: 'Schließen' });

		for (const theme of ['light', 'dark'] as const) {
			for (const width of [320, 360]) {
				for (const rootFontSize of [16, 32]) {
					await page.setViewportSize({ width, height: 800 });
					await page.emulateMedia({ colorScheme: theme });
					await page.evaluate((size) => {
						document.documentElement.style.fontSize = `${size}px`;
					}, rootFontSize);

					await opener.click();
					// The actions stay in view below the scrolling details, whatever the text size.
					await expect(close).toBeInViewport({ ratio: 1 });
					for (const button of actions) {
						await expect(button).toBeInViewport({ ratio: 1 });
						const height = await button.evaluate(
							(element) => element.getBoundingClientRect().height,
						);
						expect(height).toBeGreaterThanOrEqual(44);
						await expectNoOverflow(button);
					}

					const [first, ...rest] = actions;
					await first?.focus();
					for (const button of rest) {
						await page.keyboard.press('Tab');
						await expect(button).toBeFocused();
					}
					await page.keyboard.press('Escape');
					await expect(sheet).toBeHidden();
					await expect(opener).toBeFocused();
				}
			}
		}
	});

	test('keeps the admin remove action and confirmation readable at enlarged text', async ({
		page,
	}) => {
		test.setTimeout(60_000);
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const title = 'Spülmaschinenreinigung mit Entkalkung und gründlicher Küchenhygiene';
		const rows = [{ ...chore('actions-admin-zoom', viewer.id), title }];

		await openChores(page, [viewer], rows, [], true);
		await page.setViewportSize({ width: 320, height: 800 });
		await page.emulateMedia({ colorScheme: 'dark' });
		await page.evaluate(() => {
			document.documentElement.style.fontSize = '32px';
		});

		await openSheet(page, 'actions-admin-zoom', title);
		await page.getByRole('button', { name: `Weitere Aktionen: ${title}` }).click();

		const remove = page.getByRole('menuitem', { name: 'Aufgabe entfernen' });
		await expect(remove).toBeInViewport({ ratio: 1 });
		const removeBox = await remove.boundingBox();
		if (!removeBox) throw new Error('Admin remove action is not rendered');
		expect(removeBox.height).toBeGreaterThanOrEqual(44);
		await expectNoOverflow(remove);

		await remove.click();
		const question = page.getByRole('dialog', { name: `„${title}“ entfernen?` });
		const warning = question.getByText('Das lässt sich nicht rückgängig machen.');
		const confirmation = question.getByRole('button', { name: 'Endgültig entfernen' });
		await expect(warning).toBeVisible();
		await expect(confirmation).toBeVisible();
		const warningBox = await warning.boundingBox();
		const confirmationBox = await confirmation.boundingBox();
		if (!warningBox || !confirmationBox) throw new Error('Admin confirmation is not rendered');
		expect(warningBox.y + warningBox.height).toBeLessThanOrEqual(confirmationBox.y + 1);
		expect(confirmationBox.height).toBeGreaterThanOrEqual(44);
		await expectNoOverflow(warning);
		await expectNoOverflow(confirmation);
	});

	test('a chore removal stays pending until the server answers and is retryable after a failure', async ({
		page,
	}) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const title = 'Fenster putzen';
		const rows = [{ ...chore('removal-pending', viewer.id), title }];
		let deleteCalls = 0;
		let releaseFirstDelete: () => void = () => {};
		const firstDeleteGate = new Promise<void>((resolve) => {
			releaseFirstDelete = resolve;
		});
		await page.route(`**/api/wg/${SHARE_CODE}/chores/removal-pending`, async (route) => {
			if (route.request().method() !== 'DELETE') return route.fallback();
			deleteCalls += 1;
			if (deleteCalls === 1) {
				await firstDeleteGate;
				return route.fulfill({ status: 500, json: { error: 'server_error' } });
			}
			// The plan reloads after a removal and gets the list without the chore.
			rows.length = 0;
			return route.fulfill({ json: {} });
		});
		await openChores(page, [viewer], rows, [], true);

		const row = page.locator('#chore-removal-pending');
		const removeForGood = async () => {
			await openSheet(page, 'removal-pending', title);
			await page.getByRole('button', { name: `Weitere Aktionen: ${title}` }).click();
			await page.getByRole('menuitem', { name: 'Aufgabe entfernen' }).click();
			await page.getByRole('button', { name: 'Endgültig entfernen' }).click();
		};
		await removeForGood();
		await expect(row).toHaveAttribute('aria-busy', 'true');
		releaseFirstDelete();

		await expect(
			page.getByText('Entfernen fehlgeschlagen: Versuche es gleich erneut.'),
		).toBeVisible();
		await expect(row).toHaveAttribute('aria-busy', 'false');
		expect(deleteCalls).toBe(1);

		await removeForGood();
		await expect(row).toHaveCount(0);
		expect(deleteCalls).toBe(2);
	});

	test('hides permanent chore removal from non-admin members', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const title = 'Aufgabe delete-permission';
		const rows = [chore('delete-permission', viewer.id)];

		await openChores(page, [viewer], rows, []);
		await openSheet(page, 'delete-permission', title);
		await page.getByRole('button', { name: `Weitere Aktionen: ${title}` }).click();
		await expect(page.getByRole('menuitem', { name: 'Bearbeiten' })).toBeVisible();
		await expect(page.getByRole('menuitem', { name: 'Aufgabe entfernen' })).toHaveCount(0);
	});

	test('sends the chore version when taking over and shows the conflict message', async ({
		page,
	}) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const flatmate: FixtureMember = {
			id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
			name: 'Mina',
			color: null,
			active: true,
		};
		const updatedAt = '2026-10-01T09:00:00.000Z';
		const title = 'Aufgabe take-over-version';
		const versioned = { ...chore('take-over-version', flatmate.id), updatedAt };
		let body: Record<string, unknown> | null = null;
		await page.route(`**/api/wg/${SHARE_CODE}/chores/take-over-version`, (route) => {
			if (route.request().method() !== 'PATCH') return route.fallback();
			body = route.request().postDataJSON();
			return route.fulfill({ status: 409, json: { error: 'chore_changed' } });
		});

		await openChores(page, [viewer, flatmate], [versioned], []);
		const sheet = await openSheet(page, 'take-over-version', title);
		await sheet.getByRole('button', { name: 'Übernehmen', exact: true }).click();

		await expect
			.poll(() => body)
			.toEqual({ assignedMemberId: CURRENT_MEMBER, expectedUpdatedAt: updatedAt });
		await expect(
			page.getByText(
				'Die Aufgabe wurde inzwischen geändert. Der Plan wird neu geladen, bitte versuche es erneut.',
			),
		).toBeVisible();
	});

	test('taking over can be taken back', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const flatmate: FixtureMember = {
			id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
			name: 'Mina',
			color: null,
			active: true,
		};
		const late = {
			...chore('take-over-undo', flatmate.id),
			nextDueAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
			updatedAt: '2026-10-01T09:00:00.000Z',
		};
		const saved = { ...late, updatedAt: '2026-10-01T10:00:00.000Z' };
		const bodies: unknown[] = [];
		await page.route(`**/api/wg/${SHARE_CODE}/chores/take-over-undo`, (route) => {
			if (route.request().method() !== 'PATCH') return route.fallback();
			bodies.push(route.request().postDataJSON());
			return route.fulfill({ json: { chore: saved } });
		});

		await openChores(page, [viewer, flatmate], [late], []);
		await page.getByRole('button', { name: `Übernehmen: ${late.title}` }).click();
		await expect(page.getByText(`„${late.title}“ ist jetzt deine Aufgabe.`)).toBeVisible();
		await page.getByRole('button', { name: 'Rückgängig' }).click();
		await expect
			.poll(() => bodies)
			.toEqual([
				{ assignedMemberId: CURRENT_MEMBER, expectedUpdatedAt: late.updatedAt },
				{ assignedMemberId: flatmate.id, expectedUpdatedAt: saved.updatedAt },
			]);
	});

	test('offers other members for an absence only to admins', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const other: FixtureMember = { id: 'anna', name: 'Anna', color: null, active: true };

		await openChores(page, [viewer, other], [chore('absence-select', viewer.id)], []);
		const form = await openAbsenceForm(page);
		await expect(form.getByLabel('Von', { exact: true })).toBeVisible();
		await expect(form.getByRole('radio')).toHaveCount(0);
	});

	test('admins can pick another member for an absence', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const other: FixtureMember = { id: 'anna', name: 'Anna', color: null, active: true };

		await openChores(page, [viewer, other], [chore('absence-admin', viewer.id)], [], true);
		const form = await openAbsenceForm(page);
		await expect(form.getByRole('radio')).toHaveCount(2);
		await expect(form.getByRole('radio', { name: 'Du', exact: true })).toBeChecked();
		// The radio button itself is visually hidden; the face with the name is what people tap.
		await form.getByText('Anna', { exact: true }).click();
		await expect(form.getByRole('radio', { name: 'Anna', exact: true })).toBeChecked();
	});

	test('explains an absence that overlaps an existing one', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };

		await openChores(page, [viewer], [chore('absence-overlap', viewer.id)], []);
		await page.route(`**/api/wg/${SHARE_CODE}/absences`, (route) =>
			route.request().method() === 'POST'
				? route.fulfill({
						status: 409,
						json: { error: 'absence_overlaps_existing', code: 'absence_overlaps_existing' },
					})
				: route.fallback(),
		);
		const form = await openAbsenceForm(page);
		const day = (offset: number) =>
			new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
		await form.getByLabel('Von', { exact: true }).fill(day(2));
		await form.getByLabel('Bis', { exact: true }).fill(day(4));
		await form.getByRole('button', { name: 'Abwesenheit speichern' }).click();
		await expect(
			page.getByText(
				'Abwesenheit konnte nicht gespeichert werden: Für diese Person gibt es im Zeitraum schon eine Abwesenheit.',
			),
		).toBeVisible();
	});

	test('rejects an absence that already ended', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		let posts = 0;

		await openChores(page, [viewer], [chore('absence-past', viewer.id)], []);
		await page.route(`**/api/wg/${SHARE_CODE}/absences`, (route) => {
			if (route.request().method() !== 'POST') return route.fallback();
			posts += 1;
			return route.fulfill({ json: { absence: null } });
		});
		const form = await openAbsenceForm(page);
		await form.getByLabel('Von', { exact: true }).fill('2020-01-01');
		await form.getByLabel('Bis', { exact: true }).fill('2020-01-05');
		await form.getByRole('button', { name: 'Abwesenheit speichern' }).click();
		await expect(
			page.getByText('Das Ende der Abwesenheit liegt in der Vergangenheit.'),
		).toBeVisible();
		expect(posts).toBe(0);
	});

	test('shows the authoritative next member and labels the viewer as du', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const absentMember: FixtureMember = { id: 'ben', name: 'Ben', color: null, active: true };
		const choreOwner: FixtureMember = { id: 'anna', name: 'Anna', color: null, active: true };
		const departedMember: FixtureMember = { id: 'dora', name: 'Dora', color: null, active: false };
		const members = [viewer, absentMember, choreOwner, departedMember];
		const chores = [chore('viewer-next', 'anna')];
		const absences = [absence(absentMember)];
		const activeMembers = members
			.filter((member) => member.active)
			.map(({ id, name }) => ({ id, name }));
		const nextMember = chooseNextAvailableMember({
			members: activeMembers,
			currentMemberId: 'anna',
			absentMemberIds: ['ben'],
			chores,
		});
		expect(nextMember).toBe(CURRENT_MEMBER);

		await openChores(page, members, chores, absences);
		const row = page.locator('#chore-viewer-next');
		await expect(row).toContainText('Zuständig: Anna');
		// The follow-up assignee is shown in the sheet, not in the row.
		await expect(row).not.toContainText('Danach');
		const sheet = await openSheet(page, 'viewer-next', 'Aufgabe viewer-next');
		await expect(detail(sheet, 'Danach')).toContainText('Du');
	});

	test('states when no active member is eligible for the next round', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const choreOwner: FixtureMember = { id: 'anna', name: 'Anna', color: null, active: true };
		const departedMember: FixtureMember = { id: 'dora', name: 'Dora', color: null, active: false };
		const members = [viewer, choreOwner, departedMember];
		const chores = [chore('no-successor', 'anna')];
		const nextDueCoveredUntil = new Date(Date.now() + 8 * 86_400_000).toISOString();
		const absences = [absence(viewer), absence(choreOwner)].map((entry) => ({
			...entry,
			endDate: nextDueCoveredUntil,
		}));
		const activeMembers = members
			.filter((member) => member.active)
			.map(({ id, name }) => ({ id, name }));
		const nextMember = chooseNextAvailableMember({
			members: activeMembers,
			currentMemberId: 'anna',
			absentMemberIds: [CURRENT_MEMBER, 'anna'],
			chores,
		});
		expect(nextMember).toBeNull();

		await openChores(page, members, chores, absences);
		const row = page.locator('#chore-no-successor');
		await expect(row.getByText('Dora', { exact: true })).toHaveCount(0);
		const sheet = await openSheet(page, 'no-successor', 'Aufgabe no-successor');
		await expect(detail(sheet, 'Danach')).toHaveText('Niemand verfügbar');
	});

	test('wraps a long predicted name at phone widths in both themes', async ({ page }, testInfo) => {
		const owner: FixtureMember = { id: 'anna', name: 'Anna', color: null, active: true };
		const longNext: FixtureMember = {
			id: 'long-next',
			name: 'Alexandria-Winterstein-Schwarzenberg',
			color: null,
			active: true,
		};
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const members = [owner, longNext, viewer];
		const chores = [chore('long-next', owner.id)];
		const predicted = chooseNextAvailableMember({
			members: members.map(({ id, name }) => ({ id, name })),
			currentMemberId: owner.id,
			absentMemberIds: [],
			chores,
		});
		expect(predicted).toBe(longNext.id);

		await openChores(page, members, chores, []);
		const sheet = await openSheet(page, 'long-next', 'Aufgabe long-next');
		const next = detail(sheet, 'Danach');
		await expect(next).toContainText(longNext.name);

		for (const theme of ['light', 'dark'] as const) {
			for (const width of [320, 390]) {
				await page.setViewportSize({ width, height: 844 });
				await page.emulateMedia({ colorScheme: theme });
				await next.scrollIntoViewIfNeeded();
				await expectNoOverflow(next);
				const layout = await page.evaluate(() => ({
					viewport: document.documentElement.clientWidth,
					page: document.documentElement.scrollWidth,
				}));
				expect(layout.page).toBeLessThanOrEqual(layout.viewport);
				await page.screenshot({
					path: testInfo.outputPath(`putzen-${width}-${theme}.png`),
					animations: 'disabled',
				});
			}
		}
	});

	test('restores the automatic assignee for a titled draft and posts it', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		await openChores(page, [viewer], [], []);
		await page.getByRole('button', { name: 'Putzaufgabe hinzufügen' }).click();

		const title = page.getByPlaceholder('z. B. Müll rausbringen');
		const assignee = page.getByRole('radio', { name: 'Du', exact: true });
		await title.fill('Automatisch zugewiesener Entwurf');
		await expect(assignee).toBeChecked();
		await page.reload();
		// A draft does not expand the form by itself; only „Putzaufgabe hinzufügen“ reveals it.
		await expect(title).toBeHidden();
		await page.getByRole('button', { name: 'Putzaufgabe hinzufügen' }).click();
		await expect(title).toBeVisible();
		await expect(title).toHaveValue('Automatisch zugewiesener Entwurf');
		await expect(assignee).toBeChecked();

		let postedAssigneeId: unknown;
		await page.route(`**/api/wg/${SHARE_CODE}/chores`, async (route) => {
			if (route.request().method() === 'POST') {
				postedAssigneeId = route.request().postDataJSON().assignedMemberId;
				await route.fulfill({ status: 201, json: { warning: null } });
				return;
			}
			await route.fallback();
		});
		await page.getByRole('button', { name: 'Aufgabe speichern' }).click();
		await expect.poll(() => postedAssigneeId).toBe(CURRENT_MEMBER);
	});

	test('names a rate limit as retryable instead of a generic save failure', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		await openChores(page, [viewer], [], []);
		await page.getByRole('button', { name: 'Putzaufgabe hinzufügen' }).click();
		await page.getByPlaceholder('z. B. Müll rausbringen').fill('Zu schnell');
		// The middleware answers with `rate_limited`, not `too_many_requests`.
		await page.route(`**/api/wg/${SHARE_CODE}/chores`, async (route) => {
			if (route.request().method() === 'POST') {
				await route.fulfill({ status: 429, json: { error: 'rate_limited' } });
				return;
			}
			await route.fallback();
		});
		await page.getByRole('button', { name: 'Aufgabe speichern' }).click();
		await expect(
			page.getByText(
				'Putzaufgabe konnte nicht gespeichert werden: Zu viele Anfragen. Warte kurz und versuche es dann erneut.',
			),
		).toBeVisible();
	});

	test('names an expired session and maintenance mode and keeps the draft', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		await openChores(page, [viewer], [], []);
		await page.getByRole('button', { name: 'Putzaufgabe hinzufügen' }).click();
		const title = page.getByPlaceholder('z. B. Müll rausbringen');
		await title.fill('Entwurf bleibt');
		let failure: { status: number; json: Record<string, string> } = {
			status: 401,
			json: { error: 'auth_required', code: 'auth_required' },
		};
		await page.route(`**/api/wg/${SHARE_CODE}/chores`, async (route) => {
			if (route.request().method() === 'POST') {
				await route.fulfill(failure);
				return;
			}
			await route.fallback();
		});
		await page.getByRole('button', { name: 'Aufgabe speichern' }).click();
		await expect(
			page.getByText(
				'Putzaufgabe konnte nicht gespeichert werden: Deine Sitzung ist abgelaufen. Melde dich neu an.',
			),
		).toBeVisible();
		await expect(title).toHaveValue('Entwurf bleibt');
		// Middleware with MIGRATION_READ_ONLY: 503 `migration_read_only`.
		failure = { status: 503, json: { error: 'migration_read_only', retryAfter: '300' } };
		await page.getByRole('button', { name: 'Aufgabe speichern' }).click();
		await expect(
			page.getByText(
				'Putzaufgabe konnte nicht gespeichert werden: Die App ist gerade in Wartung und nur lesbar. Versuche es später erneut.',
			),
		).toBeVisible();
		await expect(title).toHaveValue('Entwurf bleibt');
	});

	test('preserves explicit and legacy unassigned chore drafts', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		await openChores(page, [viewer], [], []);
		await page.getByRole('button', { name: 'Putzaufgabe hinzufügen' }).click();

		const title = page.getByPlaceholder('z. B. Müll rausbringen');
		const assignee = page.getByRole('radio', { name: 'Du', exact: true });
		const nobody = page.getByRole('radio', { name: 'Niemand', exact: true });
		await title.fill('Ohne Zuständigkeit');
		await expect(assignee).toBeChecked();
		await page.getByText('Niemand', { exact: true }).click();
		await expect(nobody).toBeChecked();
		const draftKey = buildDraftKey(SHARE_CODE, CURRENT_MEMBER, 'chore');
		await expect
			.poll(() =>
				page.evaluate((key) => {
					const raw = localStorage.getItem(key);
					return raw ? (JSON.parse(raw) as Record<string, unknown>).assigneeTouched : undefined;
				}, draftKey),
			)
			.toBe(true);
		await page.reload();
		// A draft does not expand the form by itself; only „Putzaufgabe hinzufügen“ reveals it.
		await expect(title).toBeHidden();
		await page.getByRole('button', { name: 'Putzaufgabe hinzufügen' }).click();
		await expect(title).toBeVisible();
		await expect(nobody).toBeChecked();

		await page.evaluate(
			(key) =>
				localStorage.setItem(
					key,
					JSON.stringify({
						title: 'Legacy empty assignee',
						intervalDays: 7,
						recurrenceType: 'days',
						assignedMemberId: '',
					}),
				),
			draftKey,
		);
		await page.reload();
		// A draft does not expand the form by itself; only „Putzaufgabe hinzufügen“ reveals it.
		await expect(title).toBeHidden();
		await page.getByRole('button', { name: 'Putzaufgabe hinzufügen' }).click();
		await expect(title).toBeVisible();
		await expect(title).toHaveValue('Legacy empty assignee');
		await expect(nobody).toBeChecked();
	});

	test('does not reopen an untouched empty chore form after reload', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		await openChores(page, [viewer], [], []);
		await page.getByRole('button', { name: 'Putzaufgabe hinzufügen' }).click();
		const title = page.getByPlaceholder('z. B. Müll rausbringen');
		await expect(title).toBeVisible();
		await page.reload();
		await expect(title).toBeHidden();
	});

	test('keeps each compact chore action reachable at its painted edge', async ({ page }) => {
		const viewer: FixtureMember = { id: CURRENT_MEMBER, name: 'Abu', color: null, active: true };
		const flatmate: FixtureMember = {
			id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
			name: 'Mina',
			color: null,
			active: true,
		};
		const title = 'Edge-hit dishwasher';
		// The own chore stands out as the poster, so the other one is a row with the round check.
		await openChores(
			page,
			[viewer, flatmate],
			[chore('own', viewer.id), { ...chore('edge-hit', flatmate.id), title }],
			[],
		);

		const row = page.locator('#chore-edge-hit');
		const complete = row.getByRole('button', { name: `Als erledigt markieren: ${title}` });
		const completeBox = await complete.boundingBox();
		if (!completeBox) throw new Error('The completion button is not visible.');
		// The click must reach the button: it sends the completion without a confirm step.
		const request = page.waitForRequest(/\/chores\/edge-hit\/complete$/);
		await page.mouse.click(
			completeBox.x + completeBox.width - 1,
			completeBox.y + completeBox.height / 2,
		);
		await request;
	});
});
