'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import { parseExpenseCategory } from '@/features/expenses/expense-default-category';
import {
	type ExpenseSuggestion,
	recurringTemplateSuggestion,
} from '@/features/expenses/expense-form-draft';
import { buildExpensePrefillDraft } from '@/features/expenses/expense-prefill';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import { recurringStatus } from '@/features/expenses/recurring-status';
import type { Locale } from '@/shared/i18n/locale';

/** The search params of a deep link into the form; the page clears them when the form closes. */
export const PREFILL_PARAMS = [
	'new',
	'desc',
	'amount',
	'paidBy',
	'category',
	'categoryHint',
	'recurring',
] as const;

/** The `desc`, `amount`, `paidBy`, `category` and `categoryHint` search params of a deep link into the form. */
export interface ExpensePrefillParams {
	description: string | null;
	amount: string | null;
	paidBy: string | null;
	category: string | null;
	categoryHint: string | null;
}

interface PrefillHandoffOptions {
	suggestPrefill: (prefill: ExpenseSuggestion) => void;
	members: readonly Pick<MemberOption, 'id' | 'active'>[];
	identityMemberId: string;
	prefill: ExpensePrefillParams;
	recurringId: string | null;
	recurringExpenses: readonly RecurringExpense[];
	locale: Locale;
}

/**
 * URL handoffs into the expense form (`?description=…` and `?recurring=<id>`). Each source
 * applies once per distinct URL so re-renders cannot overwrite the resident's edits.
 */
export function useExpensePrefillHandoff({
	suggestPrefill,
	members,
	identityMemberId,
	prefill: params,
	recurringId,
	recurringExpenses,
	locale,
}: PrefillHandoffOptions): void {
	const router = useRouter();
	const { shareCode, timeZone } = useWg().wg;
	const appliedPrefillRef = useRef<string | null>(null);
	const appliedRecurringRef = useRef<string | null>(null);
	const { description, amount, paidBy, category, categoryHint } = params;
	const prefillKey = `${description ?? ''}|${amount ?? ''}|${paidBy ?? ''}|${category ?? ''}|${categoryHint ?? ''}`;

	// A handoff is a new draft, so it must not overwrite unfinished input.
	useEffect(() => {
		if (recurringId) return;
		const prefill = buildExpensePrefillDraft({
			description,
			amount,
			paidByMemberId: members.find((member) => member.id === paidBy)?.id ?? identityMemberId,
		});
		if (!prefill || appliedPrefillRef.current === prefillKey) return;
		appliedPrefillRef.current = prefillKey;
		// A category code that is not one of ours is ignored.
		const prefillCategory = parseExpenseCategory(category);
		const prefillHint = parseExpenseCategory(categoryHint);
		suggestPrefill({
			...prefill,
			recurringSourceId: null,
			...(prefillCategory ? { category: prefillCategory } : {}),
			...(prefillHint ? { categoryHint: prefillHint } : {}),
		});
	}, [
		suggestPrefill,
		identityMemberId,
		members,
		description,
		amount,
		paidBy,
		category,
		categoryHint,
		prefillKey,
		recurringId,
	]);

	// `?recurring=<id>` turns a due fixed cost into a prefilled one-off expense. This creates a
	// NEW expense from the template, so it must not set `editingRecurringExpense`.
	useEffect(() => {
		if (!recurringId) return;
		if (appliedRecurringRef.current === recurringId) return;
		const template = recurringExpenses.find((item) => item.id === recurringId);
		if (!template) return;
		appliedRecurringRef.current = recurringId;
		const status = recurringStatus(template, members, timeZone);
		// Somebody in it moved out: its own page says that the shares have to change first.
		if (status === 'notBooked' || status === 'pausedMovedOut')
			router.replace(
				`/wg/${encodeURIComponent(shareCode)}/recurring?highlight=${encodeURIComponent(recurringId)}`,
			);
		else suggestPrefill(recurringTemplateSuggestion(template, locale));
	}, [
		suggestPrefill,
		router,
		shareCode,
		members,
		recurringExpenses,
		recurringId,
		locale,
		timeZone,
	]);
}
