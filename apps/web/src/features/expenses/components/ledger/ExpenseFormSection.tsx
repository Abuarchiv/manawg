'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { type ActionNotice, ActionNoticeBanner } from '@/components/wg/ActionNoticeBanner';
import { SheetBar } from '@/components/wg/SheetBar';
import { SubmitButton } from '@/components/wg/SubmitButton';
import type { Member } from '@/components/wg/WgContextProvider';
import { expenseFormModeKey, expenseSubmitLabel } from '@/features/expenses/expense-form-mode';
import type { ChangedSettledShare } from '@/features/expenses/expense-split-input';
import type {
	ExpenseFormField,
	ExpenseFormFieldErrors,
	ExpenseSplitShare,
} from '@/features/expenses/expense-types';
import type { ExpenseFormState } from '@/features/expenses/hooks/expense-page-context';
import { missingFields } from '@/features/expenses/hooks/expense-submit-validation';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { useKeyboardOpen } from '@/shared/lib/use-keyboard-open';
import { AmountField } from './AmountField';
import { DescriptionField } from './DescriptionField';
import { ExpenseDatePayerRows } from './ExpenseDatePayerRows';
import { CloseDraftDialog, ReplaceDraftDialog } from './ExpenseDraftDialogs';
import { ExpenseExtras } from './ExpenseExtras';
import { ExpenseFormNotices, SaveErrorAlert } from './ExpenseFormNotices';
import { ExpenseSplitRow } from './ExpenseSplitRow';
import { CATEGORY_GROUNDS, expensePicture } from './expense-picture';
import { SettledShareAlert } from './SettledShareAlert';
import { useExpenseFormDirty } from './use-expense-form-dirty';

const EXPENSE_DESCRIPTION_FIELD_ID = 'expense-description';
const EXPENSE_AMOUNT_FIELD_ID = 'expense-amount';

/** Who can pay and be charged in the form; the lists exclude members who moved out. */
interface ExpenseFormPeople {
	members: Member[];
	payerOptions: Member[];
	splitCandidates: Member[];
	identityMemberId: string;
}

interface ExpenseFormValidation {
	fieldErrors: ExpenseFormFieldErrors;
	/** Counts failed submit attempts; each one moves focus to the first invalid field. */
	attempt: number;
	onClear: (field: ExpenseFormField) => void;
}

interface ExpenseFormHandlers {
	onSubmit: () => void;
	onSaveRecurringTemplate: () => void;
	onCancel: () => void;
	onDiscard: () => void;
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
	/** A submit or template save is running. */
	saving: boolean;
	recurringTemplateCount: number;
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
	saving: formSaving,
	recurringTemplateCount,
	open,
}: ExpenseFormSectionProps) {
	const t = useTranslations('expenses-form');
	const locale = useLocale();
	const message = useMessage();
	const {
		description,
		setDescription,
		category,
		setCategory,
		amountStr,
		setAmountStr,
		paidByMemberId,
		setPaidByMemberId,
		splitMode,
		setSplitMode,
		recurringIntervalMonths,
		setRecurringIntervalMonths,
		manualSplits,
		setManualSplits,
		extras,
		imageUrl,
		setImageUrl,
		editingRecurringExpense,
		formError,
		conflictExpenseId,
	} = form;
	const { members, payerOptions, splitCandidates, identityMemberId } = people;
	const { fieldErrors, attempt: validationAttempt, onClear: onClearFieldError } = validation;
	const {
		onSubmit,
		onSaveRecurringTemplate,
		onCancel,
		onDiscard,
		onReloadServerVersion,
		onKeepDraft,
		onReplacePrefill,
		onExited,
	} = handlers;
	const isEditingQueuedExpense = form.queueEditType === 'expense.create';
	const isEditingQueuedRecurring = form.queueEditType === 'recurring.create';
	const isEditingExpense = form.editingExpense !== null || form.invalidEditDraft;
	const editingExpenseId = form.editingExpense?.id ?? null;
	const pendingPrefillDescription = form.pendingPrefill?.description ?? null;
	const keyboardOpen = useKeyboardOpen();
	const [confirmClose, setConfirmClose] = useState(false);
	const [replaceOpen, setReplaceOpen] = useState(false);
	const popupRef = useRef<HTMLDivElement>(null);
	const formRef = useRef<HTMLFormElement>(null);
	const formErrorRef = useRef<HTMLDivElement>(null);
	const editingTemplate = Boolean(
		editingRecurringExpense && !isEditingQueuedExpense && !isEditingQueuedRecurring,
	);
	const savesTemplate = isEditingQueuedRecurring || editingTemplate;
	const formModeKey = expenseFormModeKey({
		editingRecurringExpense,
		isEditingExpense,
		editingExpenseId,
	});
	const submitLabel = expenseSubmitLabel({ savesTemplate, editingRecurringExpense });
	const textError = (error: Message | undefined) => (error ? message(error) : undefined);
	const isDirty = useExpenseFormDirty({
		description,
		category,
		amountStr,
		paidByMemberId,
		splitMode,
		manualSplits,
		imageUrl,
		...extras.draftFields,
		recurringIntervalMonths,
		identityMemberId,
		emptyCategory: form.emptyCategory,
		formModeKey,
		startsFromCurrentValues: isEditingExpense || editingRecurringExpense !== null,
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

	// Saving while the receipt still uploads would book the expense without it.
	const [imageUploading, setImageUploading] = useState(false);
	const submitBlocked = formSaving || imageUploading || changedSettledShares.length > 0;

	function requestClose() {
		if (formSaving) return;
		if (isDirty) setConfirmClose(true);
		else onDiscard();
	}

	const hasAmount = amountStr.trim() !== '';
	const hasDescription = description.trim() !== '';
	const missing = missingFields({ amountText: amountStr, description }, previewSplits, locale);
	/** Enter goes to the other of the two required fields while it is empty, then saves. */
	function onEnter(otherId: string, otherFilled: boolean): void {
		if (otherFilled) formRef.current?.requestSubmit();
		else document.getElementById(otherId)?.focus();
	}

	return (
		<>
			<Drawer
				open={open}
				onOpenChange={(next) => !next && requestClose()}
				onOpenChangeComplete={(next) => !next && onExited()}
			>
				<DrawerContent
					ref={popupRef}
					className={cn(
						'bg-[radial-gradient(20rem_13rem_at_78%_11rem,rgb(255_255_255/0.6),transparent)] transition-[transform,height,opacity,filter,background-color] dark:bg-none',
						CATEGORY_GROUNDS[category],
					)}
					// A new expense starts with its amount; an edit leaves the keyboard closed.
					initialFocus={() =>
						isEditingExpense || editingRecurringExpense
							? popupRef.current
							: document.getElementById(EXPENSE_AMOUNT_FIELD_ID)
					}
				>
					<div className="[--secondary:rgb(255_255_255/0.6)] dark:[--secondary:rgb(255_255_255/0.14)]">
						<SheetBar title={message(title)} />
					</div>
					<form
						ref={formRef}
						noValidate
						className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
						onSubmit={(event) => {
							event.preventDefault();
							if (submitBlocked) return;
							if (editingTemplate) onSaveRecurringTemplate();
							else onSubmit();
						}}
					>
						<div className="flex min-h-20 flex-1 flex-col overflow-y-auto overscroll-contain [mask-image:linear-gradient(transparent,#000_0.75rem)]">
							<AmountField
								id={EXPENSE_AMOUNT_FIELD_ID}
								value={amountStr}
								onChange={(value) => {
									setAmountStr(value);
									onClearFieldError('amount');
									onClearFieldError('splits');
								}}
								currency={currency}
								splits={previewSplits}
								identityMemberId={identityMemberId}
								picture={expensePicture(description, category)}
								compact={keyboardOpen}
								error={textError(fieldErrors.amount)}
								disabled={formSaving}
								enterKeyHint={hasDescription ? 'done' : 'next'}
								onEnter={() => onEnter(EXPENSE_DESCRIPTION_FIELD_ID, hasDescription)}
							/>
							{/* The shadow keeps the ground white when the scroll area bounces at its end. */}
							<div className="relative -mt-7 flex flex-1 flex-col gap-4 rounded-t-[1.75rem] bg-popover px-5 pt-4 pb-3 shadow-[0_12rem_0_var(--popover)]">
								{notice && <ActionNoticeBanner notice={notice} />}
								<ExpenseFormNotices
									pendingPrefillDescription={pendingPrefillDescription}
									isEditingQueued={isEditingQueuedExpense || isEditingQueuedRecurring}
									formSaving={formSaving}
									onAskReplace={() => setReplaceOpen(true)}
								/>
								<DescriptionField
									id={EXPENSE_DESCRIPTION_FIELD_ID}
									value={description}
									onChange={(value) => {
										setDescription(value);
										onClearFieldError('description');
									}}
									category={category}
									onCategoryChange={setCategory}
									error={textError(fieldErrors.description)}
									disabled={formSaving}
									enterKeyHint={hasAmount ? 'done' : 'next'}
									onEnter={() => onEnter(EXPENSE_AMOUNT_FIELD_ID, hasAmount)}
								/>
								<div className="-mt-1.5 flex flex-col">
									<ExpenseSplitRow
										members={members}
										splitCandidates={splitCandidates}
										splitMode={splitMode}
										setSplitMode={setSplitMode}
										manualSplits={manualSplits}
										setManualSplits={setManualSplits}
										participantIds={extras.participantIds}
										setParticipantIds={extras.setParticipantIds}
										previewSplits={previewSplits}
										identityMemberId={identityMemberId}
										error={textError(fieldErrors.splits)}
										onClearError={() => onClearFieldError('splits')}
										amountStr={amountStr}
										currency={currency}
										isEditingExpense={isEditingExpense}
										disabled={formSaving}
									/>
									<ExpenseDatePayerRows
										occurredOn={extras.occurredOn}
										setOccurredOn={(value) => {
											extras.setOccurredOn(value);
											onClearFieldError('date');
										}}
										dateError={textError(fieldErrors.date)}
										paidByMemberId={paidByMemberId}
										setPaidByMemberId={setPaidByMemberId}
										payerOptions={payerOptions}
										identityMemberId={identityMemberId}
										payerLocked={isEditingExpense}
										disabled={formSaving}
									/>
									<ExpenseExtras
										shareCode={shareCode}
										imageUrl={imageUrl}
										setImageUrl={setImageUrl}
										recurringIntervalMonths={recurringIntervalMonths}
										setRecurringIntervalMonths={setRecurringIntervalMonths}
										editingRecurringExpense={editingRecurringExpense}
										isEditingQueuedExpense={isEditingQueuedExpense}
										isEditingQueuedRecurring={isEditingQueuedRecurring}
										onSaveRecurringTemplate={onSaveRecurringTemplate}
										recurringTemplateCount={recurringTemplateCount}
										formSaving={formSaving}
										onImageUploadingChange={setImageUploading}
									/>
								</div>
								<SettledShareAlert
									shares={changedSettledShares}
									members={members}
									currency={currency}
								/>
								{formError && (
									<SaveErrorAlert
										ref={formErrorRef}
										error={message(formError)}
										conflict={conflictExpenseId !== null}
										onReloadServerVersion={onReloadServerVersion}
										onKeepDraft={onKeepDraft}
									/>
								)}
							</div>
						</div>
						<div
							className={cn(
								// The fields run out softly above the button, so it shows that there is more.
								"relative flex shrink-0 flex-col gap-2 bg-popover px-5 pt-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-t before:from-popover before:to-transparent before:content-['']",
								// The keyboard covers the safe area, so more of the form stays visible.
								keyboardOpen ? 'pb-2' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]',
							)}
						>
							<SubmitButton
								missing={missing}
								pending={formSaving}
								disabled={submitBlocked}
								aria-label={message(submitLabel.accessibleName)}
							>
								{message(submitLabel.text)}
							</SubmitButton>
							{editingTemplate && (
								<Button
									type="button"
									size="lg"
									variant="secondary"
									disabled={submitBlocked}
									onClick={onSubmit}
								>
									{t('submit.saveAsExpense')}
								</Button>
							)}
						</div>
					</form>
				</DrawerContent>
			</Drawer>
			<ReplaceDraftDialog
				open={replaceOpen}
				onOpenChange={setReplaceOpen}
				prefillDescription={pendingPrefillDescription}
				onReplace={onReplacePrefill}
			/>
			<CloseDraftDialog
				open={confirmClose}
				onOpenChange={setConfirmClose}
				onDiscard={onDiscard}
				onKeep={onCancel}
			/>
		</>
	);
}
