'use client';

import { useLocale } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
	buildDraftKey,
	isEmptyModuleDraft,
	readDraft,
	removeDraft,
	writeDraft,
} from '@/core/offline/drafts';
import { formatCentsInput } from '@/core/utils/amount';
import { isoToInputDate } from '@/core/utils/local-date';
import { putAside, takeAside } from '@/features/expenses/expense-aside-drafts';
import {
	type ExpenseDraft,
	type ExpenseEditReference,
	type ExpenseSuggestion,
	parseDraftEditTarget,
	participantsOrAll,
	queuedEqualParticipants,
	type SplitMode,
	splitsToManualInput,
} from '@/features/expenses/expense-form-draft';
import {
	equalSplitParticipants,
	templateShareInputs,
} from '@/features/expenses/expense-split-input';
import type { Expense, RecurringExpense } from '@/features/expenses/expense-types';
import { useExpenseCategory } from '@/features/expenses/hooks/use-expense-category';
import { useExpenseFormExtras } from '@/features/expenses/hooks/use-expense-form-extras';
import {
	type ExpensePrefillParams,
	useExpensePrefillHandoff,
} from '@/features/expenses/hooks/use-expense-prefill-handoff';
import { useExpenseQueuedFields } from '@/features/expenses/hooks/use-expense-queued-fields';
import type { Message } from '@/shared/i18n/message';

/** The member fields this hook reads; structural so it needs no WG context provider. */
interface FormMember {
	id: string;
	active: boolean;
}

interface UseExpenseFormOptions {
	shareCode: string;
	members: readonly FormMember[];
	identityMemberId: string;
	// URL handoffs preserve an existing draft until the resident explicitly replaces it.
	prefill: ExpensePrefillParams;
	recurringId: string | null;
	/** The loaded expenses, newest first; the default category is read from them. */
	expenses: readonly Pick<Expense, 'description' | 'category' | 'paidByMemberId'>[];
	/** Resolves `recurringId`, whose template may not be loaded yet. */
	recurringExpenses: readonly RecurringExpense[];
}

/**
 * Owns everything the expense form edits: the field values, which entity is
 * being edited, the inline error, and the localStorage draft that survives a
 * reload or an accidental navigation.
 *
 * Its boundary is the `start*`/`reset` entry points below; saving is not part of it.
 */
export function useExpenseForm({
	shareCode,
	members,
	identityMemberId,
	prefill: prefillParams,
	recurringId,
	expenses,
	recurringExpenses,
}: UseExpenseFormOptions) {
	const locale = useLocale();
	const [showForm, setShowForm] = useState(false);
	const [description, setDescriptionState] = useState('');
	const categoryState = useExpenseCategory(identityMemberId, expenses);
	const { category, setCategory } = categoryState;
	const [amountStr, setAmountStr] = useState('');
	const [imageUrl, setImageUrl] = useState<string | null>(null);
	const [paidByMemberId, setPaidByMemberId] = useState<string>(identityMemberId);
	const [splitMode, setSplitMode] = useState<SplitMode>('equal');
	const [manualSplits, setManualSplits] = useState<Record<string, string>>({});
	const [formError, setFormError] = useState<Message | null>(null);
	const [conflictExpenseId, setConflictExpenseId] = useState<string | null>(null);
	const [editingExpense, setEditingExpense] = useState<ExpenseEditReference | null>(null);
	const [editingRecurringExpense, setEditingRecurringExpense] = useState<RecurringExpense | null>(
		null,
	);
	const {
		draftFields: queuedDraftFields,
		clear: clearQueued,
		restore: restoreQueued,
		...queued
	} = useExpenseQueuedFields();
	const { queueEditId, setRecurringIntervalMonths } = queued;
	const [draftHydrated, setDraftHydrated] = useState(false);
	const [invalidEditDraft, setInvalidEditDraft] = useState(false);
	const [pendingPrefill, setPendingPrefill] = useState<ExpenseSuggestion | null>(null);
	const [recurringSourceId, setRecurringSourceId] = useState<string | null>(null);
	/** The form holds entries from an earlier visit, which the resident may have forgotten. */
	const [draftKept, setDraftKept] = useState(false);
	const extras = useExpenseFormExtras();
	const { restore: restoreCategory } = categoryState;

	const draftKey = buildDraftKey(shareCode, identityMemberId, 'expense');
	/** Where kept drafts wait while the form edits something else. */
	const asideKey = `${draftKey}:aside`;
	// Lets the once-per-draft restore read the current members.
	const membersRef = useRef(members);
	membersRef.current = members;

	/** Typing a description known from earlier expenses pre-selects its category. */
	function setDescription(next: string): void {
		setDescriptionState(next);
		if (!editingExpense && !editingRecurringExpense && !queueEditId && !recurringSourceId) {
			categoryState.followDescription(next);
		}
	}

	const { restore: restoreExtras, setParticipantIds } = extras;
	const restoreDraft = useCallback(
		(draft: ExpenseDraft): void => {
			const empty = isEmptyModuleDraft('expense', draft, identityMemberId);
			setDraftKept(!empty && !draft.queueEditId);
			// Only editing from the offline queue opens the form directly.
			if (draft.queueEditId && !empty) setShowForm(true);
			const target = parseDraftEditTarget(draft.editingExpense);
			if (target.kind === 'valid') {
				setEditingExpense(target.reference);
			} else if (target.kind === 'invalid') {
				setInvalidEditDraft(true);
				setShowForm(true);
				setFormError({ key: 'expenses-form.notices.draftBrokenKept' });
			}
			if (draft.description) setDescriptionState(draft.description);
			// A draft is untrusted storage; only known category codes are restored.
			restoreCategory(draft);
			if (draft.amountStr) setAmountStr(draft.amountStr);
			if (draft.imageUrl !== undefined) setImageUrl(draft.imageUrl);
			if (draft.paidByMemberId) setPaidByMemberId(draft.paidByMemberId);
			// Queued expenses always carry per-person amounts; an equal split stays an equal split.
			const queuedParticipants =
				draft.queueEditId !== undefined && draft.splitMode === 'manual'
					? queuedEqualParticipants(draft, membersRef.current, locale)
					: null;
			if (draft.splitMode) setSplitMode(queuedParticipants ? 'equal' : draft.splitMode);
			if (draft.manualSplits && !queuedParticipants) setManualSplits(draft.manualSplits);
			// An untouched form opens on today, not on the day it was last open.
			restoreExtras(empty ? { ...draft, occurredOn: null } : draft);
			if (queuedParticipants) {
				setParticipantIds(participantsOrAll(queuedParticipants, membersRef.current));
			}
			if (typeof draft.recurringSourceId === 'string')
				setRecurringSourceId(draft.recurringSourceId);
			restoreQueued(draft);
		},
		[identityMemberId, locale, restoreCategory, restoreExtras, restoreQueued, setParticipantIds],
	);

	// Restore the stored draft once; `draftHydrated` keeps the empty initial state from overwriting it.
	useEffect(() => {
		const draft = readDraft<ExpenseDraft>(draftKey);
		if (draft) restoreDraft(draft);
		setDraftHydrated(true);
	}, [draftKey, restoreDraft]);

	useEffect(() => {
		if (!draftHydrated) return;
		writeDraft(draftKey, {
			...readDraft<ExpenseDraft>(draftKey),
			recurringSourceId,
			editingExpense: invalidEditDraft ? { invalid: true } : editingExpense,
			description,
			category,
			lastCategory: categoryState.lastCategory,
			amountStr,
			imageUrl,
			paidByMemberId,
			splitMode,
			manualSplits,
			...extras.draftFields,
			...queuedDraftFields,
		});
	}, [
		extras.draftFields,
		amountStr,
		category,
		categoryState.lastCategory,
		description,
		editingExpense,
		invalidEditDraft,
		draftHydrated,
		draftKey,
		imageUrl,
		manualSplits,
		paidByMemberId,
		queuedDraftFields,
		recurringSourceId,
		splitMode,
	]);

	// A draft can name a member who has since left or come from another identity; without this the
	// payer select would show an empty value.
	useEffect(() => {
		if (!draftHydrated) return;
		if (members.some((m) => m.id === paidByMemberId)) return;
		setPaidByMemberId(identityMemberId);
	}, [draftHydrated, identityMemberId, members, paidByMemberId]);

	const { applyPrefill: applyCategoryPrefill } = categoryState;
	const applyPrefill = useCallback(
		(prefill: ExpenseSuggestion): void => {
			writeDraft(draftKey, prefill);
			setRecurringSourceId(prefill.recurringSourceId);
			clearQueued();
			setConflictExpenseId(null);
			setDescriptionState(prefill.description);
			applyCategoryPrefill(prefill.description, prefill.category, prefill.categoryHint);
			setAmountStr(prefill.amountStr);
			setImageUrl(prefill.imageUrl);
			setPaidByMemberId(prefill.paidByMemberId);
			setSplitMode(prefill.splitMode);
			setManualSplits(prefill.manualSplits);
			extras.reset();
			setEditingExpense(null);
			setInvalidEditDraft(false);
			setEditingRecurringExpense(null);
			setFormError(null);
			setPendingPrefill(null);
			setDraftKept(false);
			setShowForm(true);
		},
		[draftKey, extras.reset, applyCategoryPrefill, clearQueued],
	);

	const suggestPrefill = useCallback(
		(prefill: ExpenseSuggestion): void => {
			const draft = readDraft<ExpenseDraft>(draftKey);
			if (draft && !isEmptyModuleDraft('expense', draft, identityMemberId)) {
				setPendingPrefill(prefill);
				setShowForm(true);
			} else {
				applyPrefill(prefill);
			}
		},
		[applyPrefill, draftKey, identityMemberId],
	);

	useExpensePrefillHandoff({
		suggestPrefill,
		members,
		identityMemberId,
		prefill: prefillParams,
		recurringId,
		recurringExpenses,
		locale,
	});

	/** Empties the form; then the draft that waited last comes back into it. */
	function resetForm(onlyNew = false): void {
		removeDraft(draftKey);
		setRecurringSourceId(null);
		setDescriptionState('');
		categoryState.reset();
		setAmountStr('');
		setImageUrl(null);
		setPaidByMemberId(identityMemberId);
		setSplitMode('equal');
		setManualSplits({});
		extras.reset();
		setFormError(null);
		setConflictExpenseId(null);
		setEditingExpense(null);
		setInvalidEditDraft(false);
		setEditingRecurringExpense(null);
		clearQueued();
		setPendingPrefill(null);
		setDraftKept(false);
		const waiting = takeAside(asideKey, onlyNew);
		if (waiting) restoreDraft(waiting);
	}

	/** Editing takes over the form: a draft kept in it waits until that is done. */
	function beginEdit(): void {
		const draft = draftKept && readDraft<ExpenseDraft>(draftKey);
		if (draft) putAside(asideKey, draft);
		setDraftKept(false);
		setRecurringSourceId(null);
		setPendingPrefill(null);
		setFormError(null);
		setConflictExpenseId(null);
		clearQueued();
		setInvalidEditDraft(false);
		setShowForm(true);
	}

	/** "New" never goes on with an edit that was left open: that waits like any other draft. */
	function startNew(): void {
		const edit = editingExpense && !queueEditId && !pendingPrefill;
		const draft = edit && readDraft<ExpenseDraft>(draftKey);
		if (draft) {
			resetForm(true);
			putAside(asideKey, draft);
		}
		setShowForm(true);
	}

	function startEdit(expense: Expense): void {
		beginEdit();
		setDescriptionState(expense.description);
		setCategory(expense.category);
		setAmountStr(formatCentsInput(expense.amountCents, locale));
		setImageUrl(expense.imageUrl);
		setPaidByMemberId(expense.paidByMemberId);
		// "Equal" only as largest-remainder rounding produces it among active members (all or a
		// subset); a share that differs by a cent or of someone who moved out makes it a manual split.
		const participants = equalSplitParticipants(expense.amountCents, expense.splits, members);
		extras.load({
			occurredOn: isoToInputDate(expense.occurredAt),
			participantIds: participants ? participantsOrAll(participants, members) : null,
		});
		setSplitMode(participants ? 'equal' : 'manual');
		setManualSplits(participants ? {} : splitsToManualInput(expense.splits, locale));
		setEditingExpense({ id: expense.id, updatedAt: expense.updatedAt, currency: expense.currency });
		setEditingRecurringExpense(null);
	}

	/** Keeps the draft; the next save checks against the current server version. */
	function rebaseEdit(updatedAt: string): void {
		setEditingExpense((current) => (current ? { ...current, updatedAt } : current));
	}

	function startRecurringEdit(template: RecurringExpense): void {
		beginEdit();
		setDescriptionState(template.description);
		setCategory(template.category);
		setAmountStr(formatCentsInput(template.amountCents, locale));
		setImageUrl(null);
		setPaidByMemberId(template.paidByMemberId);
		// A template stores explicit per-member amounts, so editing it starts in manual mode even
		// when they happen to be equal. Only stored share weights reopen as a split by shares.
		const weights = templateShareInputs(template.splits);
		setSplitMode(weights ? 'shares' : 'manual');
		setManualSplits(weights ?? splitsToManualInput(template.splits, locale));
		extras.reset();
		setRecurringIntervalMonths(template.intervalMonths);
		setEditingExpense(null);
		setEditingRecurringExpense(template);
	}

	return {
		showForm,
		setShowForm,
		description,
		setDescription,
		category,
		setCategory,
		emptyCategory: categoryState.emptyCategory,
		rememberCategory: categoryState.remember,
		amountStr,
		setAmountStr,
		imageUrl,
		setImageUrl,
		paidByMemberId,
		setPaidByMemberId,
		splitMode,
		setSplitMode,
		manualSplits,
		setManualSplits,
		extras,
		formError,
		setFormError,
		conflictExpenseId,
		setConflictExpenseId,
		// Read-only: `startEdit` enters edit mode and `resetForm` leaves it.
		editingExpense,
		invalidEditDraft,
		editingRecurringExpense,
		setEditingRecurringExpense,
		...queued,
		draftKey,
		pendingPrefill,
		recurringSourceId,
		draftKept,
		/** Closes the form with what is in it, for a later visit. */
		keepDraft: () => {
			setDraftKept(true);
			setShowForm(false);
		},
		acceptPendingPrefill: () => pendingPrefill && applyPrefill(pendingPrefill),
		resetForm,
		draftHydrated,
		startNew,
		startEdit,
		rebaseEdit,
		startRecurringEdit,
	};
}
