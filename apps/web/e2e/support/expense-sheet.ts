// The ledger rows of the expenses page and the sheet a row opens.

import { expect, type Locator, type Page } from '@playwright/test';

/** The row of an expense; its name goes on with who paid and the amounts. */
export function expenseRow(page: Page, description: string): Locator {
	const name = description.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	return page.getByRole('button', { name: new RegExp(`^Details öffnen: ${name}(?!\\S)`) });
}

export async function openExpense(page: Page, description: string): Promise<Locator> {
	await expenseRow(page, description).click();
	const sheet = page.getByRole('dialog', { name: 'Ausgabe', exact: true });
	await expect(sheet).toBeVisible();
	return sheet;
}

/** Opens the form for an expense the viewer paid. */
export async function editExpense(page: Page, description: string): Promise<Locator> {
	const sheet = await openExpense(page, description);
	await sheet.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
	const form = page.getByRole('dialog', { name: 'Ausgabe bearbeiten', exact: true });
	await expect(form).toBeVisible();
	return form;
}
