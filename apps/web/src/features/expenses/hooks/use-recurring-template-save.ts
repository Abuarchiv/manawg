'use client';

import { useLocale } from 'next-intl';
import { useRef, useState } from 'react';
import {
	createIdempotencyKey,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { enqueueOfflineAction } from '@/core/offline/offline-client';
import { createQueuedRecurring } from '@/core/offline/offline-queue';
import { parseAmount } from '@/core/utils/amount';
import { todayAsPickedDate } from '@/core/utils/local-date';
import { parseTimestamp } from '@/core/utils/time';
import { recurringTemplateSaveError, splitInputError } from '@/features/expenses/expense-errors';
import { manualSplitsFingerprint } from '@/features/expenses/expense-split-input';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { planTemplateSchedule } from '@/features/expenses/recurring-template-plan';
import { useMessage } from '@/shared/i18n/message';
import type { ExpenseFormState, ExpensePageContext } from './expense-page-context';
import { validateDescriptionAndAmount } from './expense-submit-validation';
import { nextRepeat } from './next-repeat';
import type { ExpenseFormSupport } from './use-expense-form-support';

type TemplateValues = Pick<
	RecurringExpense,
	| 'description'
	| 'category'
	| 'amountCents'
	| 'currency'
	| 'paidByMemberId'
	| 'intervalMonths'
	| 'nextDueAt'
	| 'splits'
> & { anchorAt?: string };

type TemplateResult = { ok: true; queued: boolean } | { ok: false; status: number; error: string };

/**
 * Fixed costs from the expense form: a new expense that repeats, an entry from the offline queue,
 * or an existing one (compare-and-set on the due date).
 */
export function useRecurringTemplateSave(
	ctx: ExpensePageContext,
	form: ExpenseFormState,
	support: ExpenseFormSupport,
) {
	const t = useMessage();
	const locale = useLocale();
	const { wg, identity, notify, updateRecurringExpenses, reload, refreshQueuedCount } = ctx;
	const recurringApiUrl = `/api/wg/${encodeURIComponent(wg.shareCode)}/recurring-expenses`;
	const [savingRecurringTemplate, setSavingRecurringTemplate] = useState(false);
	const savingRecurringTemplateRef = useRef(false);
	const templateRequestRef = useRef<{ fingerprint: string; key: string } | null>(null);

	/** Creates a fixed cost. Without a definite answer it waits in the queue and is sent again under the same key. */
	async function createTemplate(
		values: TemplateValues,
		idempotencyKey: string,
	): Promise<TemplateResult> {
		const res = await apiFetch<{ recurringExpense: RecurringExpense }>(recurringApiUrl, {
			method: 'POST',
			memberId: identity.memberId,
			headers: { 'Idempotency-Key': idempotencyKey },
			body: JSON.stringify(values),
		});
		let created: RecurringExpense;
		if (res.ok) {
			created = res.data.recurringExpense;
		} else {
			if (shouldReleaseIdempotencyKey(res.status, res.error)) return res;
			const queued = createQueuedRecurring({
				wgId: wg.id,
				shareCode: wg.shareCode,
				memberId: identity.memberId,
				idempotencyKey,
				...values,
			});
			if ((await enqueueOfflineAction(queued)) === 0) return res;
			refreshQueuedCount();
			const { anchorAt: _anchorAt, ...shown } = values;
			created = { ...shown, id: queued.id, lastCreatedAt: null, pausedAt: null };
		}
		updateRecurringExpenses((current) =>
			current.some((item) => item.id === created.id) ? current : [...current, created],
		);
		return { ok: true, queued: !res.ok };
	}

	/**
	 * Makes the expense just saved a fixed cost if it repeats: true once the server has it, false
	 * when it did not work, undefined while it waits for a connection.
	 */
	async function repeatExpense(amountCents: number, day: string): Promise<boolean | undefined> {
		const { repeatMonths } = form;
		if (!repeatMonths) return undefined;
		const key = createIdempotencyKey();
		const splitResult = support.buildSplits(amountCents);
		if (!key || !splitResult.ok) return false;
		const res = await createTemplate(
			{
				description: form.description.trim(),
				category: form.category,
				amountCents,
				currency: form.currency ?? wg.currency,
				paidByMemberId: form.paidByMemberId,
				intervalMonths: repeatMonths,
				...nextRepeat(day, repeatMonths, wg.timeZone),
				splits: splitResult.splits,
			},
			key,
		);
		if (!res.ok) return false;
		return res.queued ? undefined : true;
	}

	async function saveRecurringTemplate(): Promise<void> {
		if (savingRecurringTemplateRef.current) return;
		const { editingRecurringExpense, paidByMemberId, recurringIntervalMonths, splitMode } = form;
		support.setFieldErrors({});
		form.setFormError(null);
		if (support.stopQueueEdit('recurring.create')) return;
		const description = form.description.trim();
		const currency = form.currency ?? wg.currency;
		const amountCents = parseAmount(form.amountStr, currency, locale);
		const validationErrors = validateDescriptionAndAmount({
			description,
			amountCents,
			amountText: form.amountStr,
			currency,
			locale,
		});
		if (Object.keys(validationErrors).length > 0 || amountCents === null) {
			support.setValidationErrors(validationErrors);
			return;
		}
		const splitResult = support.buildSplits(amountCents);
		if (!splitResult.ok) {
			support.setValidationErrors({ splits: splitInputError(splitResult.reason) });
			return;
		}
		const { startsAt, nextDueAt } = planTemplateSchedule({
			editingNextDueAt: editingRecurringExpense?.nextDueAt ?? null,
			queuedNextDueAt: form.recurringNextDueAt ? parseTimestamp(form.recurringNextDueAt) : null,
			queuedAnchorAt: form.recurringAnchorAt,
			intervalMonths: recurringIntervalMonths,
			today: () => todayAsPickedDate(wg.timeZone),
		});
		const values: TemplateValues = {
			description,
			category: form.category,
			amountCents,
			currency,
			paidByMemberId,
			intervalMonths: recurringIntervalMonths,
			nextDueAt: nextDueAt.toISOString(),
			...(startsAt ? { anchorAt: startsAt } : {}),
			splits: splitResult.splits,
		};
		savingRecurringTemplateRef.current = true;
		setSavingRecurringTemplate(true);
		await (editingRecurringExpense
			? updateTemplate(editingRecurringExpense, values)
			: createFromQueue(
					values,
					JSON.stringify({
						...values,
						splits: [splitMode, manualSplitsFingerprint(splitMode, form.manualSplits)],
					}),
				));
		savingRecurringTemplateRef.current = false;
		setSavingRecurringTemplate(false);
	}

	/** A saved fixed cost must not turn the still open form into a new expense. */
	function closeForm(): void {
		form.resetForm();
		form.setShowForm(false);
	}

	/** Sends an entry from the offline queue with what the form made of it. */
	async function createFromQueue(values: TemplateValues, fingerprint: string): Promise<void> {
		const key = resolveIdempotencyKey(templateRequestRef.current, fingerprint);
		if (!key) {
			notify.error(t({ key: 'expenses-form.notices.keyUnavailableTemplate' }));
			return;
		}
		templateRequestRef.current = { fingerprint, key };
		const res = await createTemplate(values, key);
		if (!res.ok) {
			if (shouldReleaseIdempotencyKey(res.status, res.error)) templateRequestRef.current = null;
			if (res.status === 0) notify.error(t({ key: 'expenses-form.notices.queueBlockedDraft' }));
			else form.setFormError(recurringTemplateSaveError(res.error));
			return;
		}
		templateRequestRef.current = null;
		if (!(await support.clearEditedQueueItem(['recurring.create']))) {
			notify.error(
				t({
					key: res.queued
						? 'expenses-form.notices.offlineDraftCleanupFailed'
						: 'expenses-form.notices.draftCleanupFailed',
				}),
			);
			return;
		}
		closeForm();
		if (res.queued) notify.warning(t({ key: 'expenses-form.notices.templateSavedOffline' }));
		else notify.success(t({ key: 'expenses-form.notices.templateSaved' }));
	}

	async function updateTemplate(edited: RecurringExpense, values: TemplateValues): Promise<void> {
		const res = await apiFetch<{ recurringExpense: RecurringExpense }>(recurringApiUrl, {
			method: 'PATCH',
			memberId: identity.memberId,
			body: JSON.stringify({
				...values,
				id: edited.id,
				expectedNextDueAt: edited.nextDueAt,
				...(edited.updatedAt ? { expectedUpdatedAt: edited.updatedAt } : {}),
			}),
		});
		if (res.ok) {
			const saved = res.data.recurringExpense;
			updateRecurringExpenses((current) =>
				current.map((item) => (item.id === saved.id ? saved : item)),
			);
			closeForm();
			notify.success(t({ key: 'expenses-form.notices.templateUpdated' }));
			return;
		}
		if (res.status === 404 && res.error === 'recurring_expense_not_found') {
			closeForm();
			updateRecurringExpenses((current) => current.filter((item) => item.id !== edited.id));
			notify.error(t({ key: 'expenses-form.notices.templateGoneRemoved' }));
			void reload();
			return;
		}
		form.setFormError(recurringTemplateSaveError(res.error));
		if (res.status === 409 && res.error === 'recurring_expense_changed') void reload();
	}

	return {
		saveRecurringTemplate,
		repeatExpense,
		savingRecurringTemplate,
		forgetPendingRequest: () => {
			templateRequestRef.current = null;
		},
	};
}
