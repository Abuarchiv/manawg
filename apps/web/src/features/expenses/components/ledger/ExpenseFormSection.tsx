'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import type { ActionNotice } from '@/components/wg/ActionNoticeBanner';
import { SheetBar } from '@/components/wg/SheetBar';
import { parseAmount } from '@/core/utils/amount';
import { parseValidDate } from '@/core/utils/time';
import { findDuplicateExpense } from '@/features/expenses/duplicate-expense';
import { expenseFormModeKey, expenseSubmitLabel } from '@/features/expenses/expense-form-mode';
import {
	type ChangedSettledShare,
	remainderCandidates,
} from '@/features/expenses/expense-split-input';
import type { Expense, ExpenseSplitShare } from '@/features/expenses/expense-types';
import type { ExpenseFormState } from '@/features/expenses/hooks/expense-page-context';
import { missingFields } from '@/features/expenses/hooks/expense-submit-validation';
import { type Message, useMessage } from '@/shared/i18n/message';
import { useKeyboardOpen } from '@/shared/lib/use-keyboard-open';
import { AmountField } from './AmountField';
import { CloseDraftDialog, ReplaceDraftDialog } from './ExpenseDraftDialogs';
import {
	ExpenseFormFields,
	type ExpenseFormPeople,
	type ExpenseFormValidation,
} from './ExpenseFormFields';
import { ExpenseFormFoot } from './ExpenseFormFoot';
import { expensePicture } from './expense-picture';
import { dayLabel } from './ledger-days';
import { distributeRemainderCents } from './manual-split-distribute';
import { type SaveBlocker, saveBlocker } from './save-blocker';
import { useExpenseFormDirty } from './use-expense-form-dirty';

const EXPENSE_DESCRIPTION_FIELD_ID = 'expense-description';
const EXPENSE_AMOUNT_FIELD_ID = 'expense-amount';

/** Focus alone does not scroll when the field has it already. */
function leadTo(id: string): void {
	const target = document.getElementById(id);
	target?.scrollIntoView({ block: 'center' });
	target?.focus({ preventScroll: true });
}

interface ExpenseFormHandlers {
	onSubmit: () => void;
	onSaveRecurringTemplate: () => void;
	onDiscard: () => void;
	/** Closes the form and leaves what is in it for later. */
	onKeep: () => void;
	onClearDraft: () => void;
	onReloadServerVersion: () => void;
	onKeepDraft: () => void;
	onReplacePrefill: () => void;
	/** Fires after the exit animation; the form can unmount. */
	onExited: () => void;
}

interface ExpenseFormSectionProps {
	form: ExpenseFormState;
	people: ExpenseFormPeople;
	validation: ExpenseFormValidation;
	handlers: ExpenseFormHandlers;
	title: Message;
	notice: ActionNotice | null;
	shareCode: string;
	currency: string;
	changedSettledShares: ChangedSettledShare[];
	previewSplits: ExpenseSplitShare[] | null;
	/** Everything already entered, newest first. */
	expenses: readonly Expense[];
	/** A submit or template save is running. */
	saving: boolean;
	/** Controlled from outside so the sheet can fade out before unmounting. */
	open: boolean;
}

/** Saving empties the form while its sheet is still open: until it is gone, the last entries stay. */
export function ExpenseFormSection(props: ExpenseFormSectionProps) {
	const shown = useRef(props);
	if (props.open && !(props.saving && shown.current.saving)) shown.current = props;
	return <ExpenseForm {...shown.current} open={props.open} handlers={props.handlers} />;
}

function ExpenseForm({
	form,
	people,
	validation,
	handlers,
	title,
	notice,
	shareCode,
	currency,
	changedSettledShares,
	previewSplits,
	expenses,
	saving,
	open,
}: ExpenseFormSectionProps) {
	const locale = useLocale();
	const message = useMessage();
	const t = useTranslations('expenses-form');
	const {
		description,
		category,
		amountStr,
		paidByMemberId,
		splitMode,
		manualSplits,
		editingRecurringExpense,
		formError,
	} = form;
	const { members, identityMemberId } = people;
	const { fieldErrors, attempt: validationAttempt, onClear: onClearFieldError } = validation;
	const isEditingExpense = form.editingExpense !== null || form.invalidEditDraft;
	const keyboardOpen = useKeyboardOpen();
	const [confirmClose, setConfirmClose] = useState(false);
	const [replaceOpen, setReplaceOpen] = useState(false);
	const popupRef = useRef<HTMLDivElement>(null);
	const formRef = useRef<HTMLFormElement>(null);
	const formErrorRef = useRef<HTMLDivElement>(null);
	const editingTemplate = editingRecurringExpense !== null && form.queueEditId === null;
	const savesTemplate = editingTemplate || form.queueEditType === 'recurring.create';
	const submitLabel = expenseSubmitLabel({ savesTemplate, editingRecurringExpense });
	const isDirty = useExpenseFormDirty({
		description,
		category,
		amountStr,
		paidByMemberId,
		splitMode,
		manualSplits,
		imageUrl: form.imageUrl,
		...form.extras.draftFields,
		recurringIntervalMonths: form.recurringIntervalMonths,
		repeatMonths: form.repeatMonths,
		identityMemberId,
		emptyCategory: form.emptyCategory,
		formModeKey: expenseFormModeKey({
			editingRecurringExpense,
			isEditingExpense,
			editingExpenseId: form.editingExpense?.id ?? null,
			prefills: form.extras.prefills,
		}),
		startsFromCurrentValues:
			isEditingExpense || editingRecurringExpense !== null || form.extras.prefills > 0,
	});

	useEffect(() => {
		if (validationAttempt === 0) return;
		formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
	}, [validationAttempt]);

	// The head of the sheet is tall: on a small phone the keyboard would push the field out of view.
	useEffect(() => {
		if (keyboardOpen) document.activeElement?.scrollIntoView({ block: 'nearest' });
	}, [keyboardOpen]);

	// The server error sits at the end of the scroll area, below the fold on small phones.
	useEffect(() => {
		if (formError) formErrorRef.current?.scrollIntoView({ block: 'nearest' });
	}, [formError]);

	const [splitOpen, setSplitOpen] = useState(splitMode !== 'equal');
	// Opens in the same step as the error, so the invalid field can take the focus.
	if (fieldErrors.splits && !splitOpen) setSplitOpen(true);

	const nameOf = (id: string) => members.find((member) => member.id === id)?.name ?? '?';
	const missing = missingFields(
		{ amountText: amountStr, description },
		previewSplits,
		currency,
		locale,
	);
	const wrong = saveBlocker({
		amountText: amountStr,
		splitMode,
		manualSplits,
		people: people.splitCandidates,
		splits: previewSplits,
		settledNames: changedSettledShares.map((share) => nameOf(share.debtorMemberId)),
		payer: { id: paidByMemberId, name: nameOf(paidByMemberId) },
		identityMemberId,
		currency,
		locale,
	});
	// Saving while the receipt still uploads would book the expense without it.
	const [imageUploading, setImageUploading] = useState(false);
	const [receiptFile, setReceiptFile] = useState<File | null>(null);
	const waitsForReceipt = imageUploading && !missing && !wrong;
	const blocker: SaveBlocker | null = waitsForReceipt
		? { reason: { key: 'expenses-form.blocked.uploading' } }
		: wrong;

	// Only for a new expense. While saving, the list already holds the entry itself.
	const cents = parseAmount(amountStr, currency, locale);
	const duplicate =
		!saving &&
		!isEditingExpense &&
		!savesTemplate &&
		!editingRecurringExpense &&
		form.queueEditId === null &&
		cents !== null
			? findDuplicateExpense(
					{
						amountCents: cents,
						currency,
						description,
						occurredOn: form.extras.occurredOn,
					},
					expenses,
				)
			: null;
	const duplicateDate = duplicate && parseValidDate(duplicate.occurredAt);
	const duplicateHint = duplicateDate
		? t('duplicate.hint', {
				day: message(dayLabel(duplicateDate, new Date(), locale, true)),
				title: duplicate.description,
				name: nameOf(duplicate.paidByMemberId),
			})
		: null;

	function submit(): void {
		if (saving || waitsForReceipt) return;
		if (wrong?.target) {
			// The fields of a typed split can be folded away.
			if (splitMode !== 'equal') flushSync(() => setSplitOpen(true));
			leadTo(wrong.target);
			return;
		}
		if (editingTemplate) handlers.onSaveRecurringTemplate();
		else handlers.onSubmit();
	}

	function requestClose() {
		if (saving) return;
		if (isDirty) setConfirmClose(true);
		// Opened again without a change, a kept edit still differs from the saved entry.
		else if (form.draftKept && (isEditingExpense || editingRecurringExpense)) handlers.onKeep();
		else handlers.onDiscard();
	}

	/** Enter goes to the other of the two required fields while it is empty, then saves. */
	function onEnter(otherId: string, otherText: string): void {
		if (otherText.trim()) formRef.current?.requestSubmit();
		else document.getElementById(otherId)?.focus();
	}

	return (
		<>
			<Drawer
				open={open}
				onOpenChange={(next) => !next && requestClose()}
				onOpenChangeComplete={(next) => !next && handlers.onExited()}
			>
				<DrawerContent
					ref={popupRef}
					className="@container"
					// A new expense starts with its amount; an edit leaves the keyboard closed.
					initialFocus={() =>
						isEditingExpense || editingRecurringExpense
							? popupRef.current
							: document.getElementById(EXPENSE_AMOUNT_FIELD_ID)
					}
				>
					<SheetBar title={message(title)} />
					<form
						ref={formRef}
						noValidate
						className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
						onSubmit={(event) => {
							event.preventDefault();
							submit();
						}}
					>
						{/* With large text the foot would leave no room for the fields: all of it scrolls. */}
						<div className="flex min-h-20 flex-1 flex-col overflow-y-auto overscroll-contain [mask-image:linear-gradient(transparent,#000_0.75rem)] @max-[16rem]:flex-none @max-[16rem]:overflow-visible @max-[16rem]:mask-none">
							<AmountField
								id={EXPENSE_AMOUNT_FIELD_ID}
								value={amountStr}
								onChange={(value) => {
									form.setAmountStr(value);
									onClearFieldError('amount');
									onClearFieldError('splits');
								}}
								currency={currency}
								splits={previewSplits}
								identityMemberId={identityMemberId}
								picture={expensePicture(description, category, locale)}
								compact={keyboardOpen}
								error={fieldErrors.amount && message(fieldErrors.amount)}
								disabled={saving}
								enterKeyHint={description.trim() ? 'done' : 'next'}
								onEnter={() => onEnter(EXPENSE_DESCRIPTION_FIELD_ID, description)}
							/>
							<ExpenseFormFields
								form={form}
								people={people}
								validation={validation}
								notice={notice}
								shareCode={shareCode}
								currency={currency}
								changedSettledShares={changedSettledShares}
								previewSplits={previewSplits}
								saving={saving}
								savesTemplate={savesTemplate}
								splitOpen={splitOpen}
								onSplitOpenChange={setSplitOpen}
								imageUploading={imageUploading}
								onImageUploadingChange={setImageUploading}
								receiptFile={receiptFile}
								onReceiptFileChange={setReceiptFile}
								descriptionId={EXPENSE_DESCRIPTION_FIELD_ID}
								onDescriptionEnter={() => onEnter(EXPENSE_AMOUNT_FIELD_ID, amountStr)}
								formErrorRef={formErrorRef}
								onClearDraft={() => {
									handlers.onClearDraft();
									leadTo(EXPENSE_AMOUNT_FIELD_ID);
								}}
								onAskReplace={() => setReplaceOpen(true)}
								onReloadServerVersion={handlers.onReloadServerVersion}
								onKeepDraft={handlers.onKeepDraft}
							/>
						</div>
						<ExpenseFormFoot
							blocker={blocker}
							hint={duplicateHint}
							missing={missing}
							saving={saving}
							label={message(submitLabel.text)}
							accessibleName={message(submitLabel.accessibleName)}
							compact={keyboardOpen}
							onDistribute={(openCents) =>
								form.setManualSplits(
									distributeRemainderCents(
										manualSplits,
										remainderCandidates(members),
										openCents,
										currency,
										locale,
									),
								)
							}
							onSaveAsExpense={editingTemplate ? handlers.onSubmit : undefined}
						/>
					</form>
				</DrawerContent>
			</Drawer>
			<ReplaceDraftDialog
				open={replaceOpen}
				onOpenChange={setReplaceOpen}
				prefillDescription={form.pendingPrefill?.description ?? null}
				onReplace={() => {
					setReceiptFile(null);
					handlers.onReplacePrefill();
				}}
			/>
			<CloseDraftDialog
				open={confirmClose}
				onOpenChange={setConfirmClose}
				onDiscard={handlers.onDiscard}
				onKeep={handlers.onKeep}
			/>
		</>
	);
}
