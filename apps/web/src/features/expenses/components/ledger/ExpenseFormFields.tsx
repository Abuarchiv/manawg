import { useLocale } from 'next-intl';
import type { RefObject } from 'react';
import { type ActionNotice, ActionNoticeBanner } from '@/components/wg/ActionNoticeBanner';
import { type Member, useWg } from '@/components/wg/WgContextProvider';
import { formatAmountInput } from '@/core/utils/amount';
import { dayKeyOf } from '@/core/utils/flat-day';
import { todayInputValue } from '@/core/utils/local-date';
import type { ChangedSettledShare } from '@/features/expenses/expense-split-input';
import type {
	ExpenseFormField,
	ExpenseFormFieldErrors,
	ExpenseSplitShare,
} from '@/features/expenses/expense-types';
import type { ExpenseFormState } from '@/features/expenses/hooks/expense-page-context';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { DescriptionField } from './DescriptionField';
import { ExpenseDatePayerRows } from './ExpenseDatePayerRows';
import { ReceiptRow, RepeatRow } from './ExpenseExtras';
import { ExpenseFormNotices, SaveErrorAlert } from './ExpenseFormNotices';
import { ExpenseSplitRow } from './ExpenseSplitRow';
import { ReceiptReading } from './ReceiptReading';
import { SettledShareAlert } from './SettledShareAlert';

/** Who can pay and be charged in the form; the lists exclude members who moved out. */
export interface ExpenseFormPeople {
	members: Member[];
	payerOptions: Member[];
	splitCandidates: Member[];
	identityMemberId: string;
}

export interface ExpenseFormValidation {
	fieldErrors: ExpenseFormFieldErrors;
	/** Counts failed submit attempts; each one moves focus to the first invalid field. */
	attempt: number;
	onClear: (field: ExpenseFormField) => void;
}

interface ExpenseFormFieldsProps {
	form: ExpenseFormState;
	people: ExpenseFormPeople;
	validation: ExpenseFormValidation;
	notice: ActionNotice | null;
	shareCode: string;
	currency: string;
	changedSettledShares: ChangedSettledShare[];
	previewSplits: ExpenseSplitShare[] | null;
	saving: boolean;
	/** The form saves a fixed cost instead of an expense. */
	savesTemplate: boolean;
	splitOpen: boolean;
	onSplitOpenChange: (open: boolean) => void;
	imageUploading: boolean;
	onImageUploadingChange: (uploading: boolean) => void;
	/** The picture picked in this sheet; a stored one is not read again. */
	receiptFile: File | null;
	onReceiptFileChange: (file: File | null) => void;
	descriptionId: string;
	onDescriptionEnter: () => void;
	formErrorRef: RefObject<HTMLDivElement | null>;
	onClearDraft: () => void;
	onAskReplace: () => void;
	onReloadServerVersion: () => void;
	onKeepDraft: () => void;
}

/** Everything of an expense below its amount, with what stands in the way of saving on top. */
export function ExpenseFormFields({
	form,
	people,
	validation: { fieldErrors, onClear },
	notice,
	shareCode,
	currency,
	changedSettledShares,
	previewSplits,
	saving,
	savesTemplate,
	splitOpen,
	onSplitOpenChange,
	imageUploading,
	onImageUploadingChange,
	receiptFile,
	onReceiptFileChange,
	descriptionId,
	onDescriptionEnter,
	formErrorRef,
	onClearDraft,
	onAskReplace,
	onReloadServerVersion,
	onKeepDraft,
}: ExpenseFormFieldsProps) {
	const { wg } = useWg();
	const message = useMessage();
	const { extras, formError } = form;
	const { members, identityMemberId } = people;
	const textError = (error: Message | undefined) => (error ? message(error) : undefined);
	const isEditingExpense = form.editingExpense !== null || form.invalidEditDraft;
	const isQueued = form.queueEditId !== null;
	/** An expense entered for the first time: no edit, no fixed cost. */
	const isNewExpense = !savesTemplate && !isEditingExpense && !isQueued && !form.recurringSourceId;
	const locale = useLocale() as Locale;
	return (
		// The shadow keeps the ground white when the scroll area bounces at its end.
		<div className="relative -mt-7 flex flex-1 flex-col gap-4 rounded-t-[1.75rem] bg-popover px-5 pt-4 pb-3 shadow-[0_12rem_0_var(--popover)]">
			<SettledShareAlert shares={changedSettledShares} members={members} currency={currency} />
			{notice && <ActionNoticeBanner notice={notice} />}
			<ExpenseFormNotices
				pendingPrefillDescription={form.pendingPrefill?.description ?? null}
				draftKept={form.draftKept}
				onClearDraft={() => {
					onReceiptFileChange(null);
					onClearDraft();
				}}
				isEditingQueued={isQueued}
				formSaving={saving}
				onAskReplace={onAskReplace}
			/>
			<DescriptionField
				id={descriptionId}
				value={form.description}
				onChange={(value) => {
					form.setDescription(value);
					onClear('description');
				}}
				category={form.category}
				onCategoryChange={form.setCategory}
				error={textError(fieldErrors.description)}
				disabled={saving}
				enterKeyHint={form.amountStr.trim() ? 'done' : 'next'}
				onEnter={onDescriptionEnter}
			/>
			<div className="-mt-1.5 flex flex-col">
				<ExpenseSplitRow
					open={splitOpen}
					onOpenChange={onSplitOpenChange}
					members={members}
					splitCandidates={people.splitCandidates}
					splitMode={form.splitMode}
					setSplitMode={form.setSplitMode}
					manualSplits={form.manualSplits}
					setManualSplits={form.setManualSplits}
					participantIds={extras.participantIds}
					setParticipantIds={extras.setParticipantIds}
					previewSplits={previewSplits}
					identityMemberId={identityMemberId}
					error={textError(fieldErrors.splits)}
					onClearError={() => onClear('splits')}
					currency={currency}
					isEditingExpense={isEditingExpense}
					disabled={saving}
				/>
				<ExpenseDatePayerRows
					occurredOn={extras.occurredOn}
					setOccurredOn={(value) => {
						extras.setOccurredOn(value);
						onClear('date');
					}}
					dateError={textError(fieldErrors.date)}
					paidByMemberId={form.paidByMemberId}
					setPaidByMemberId={(id) => {
						form.setPaidByMemberId(id);
						onClear('splits');
					}}
					payerOptions={people.payerOptions}
					identityMemberId={identityMemberId}
					payerLocked={isEditingExpense}
					disabled={saving}
				/>
				<ReceiptRow
					shareCode={shareCode}
					imageUrl={form.imageUrl}
					setImageUrl={form.setImageUrl}
					uploading={imageUploading}
					onUploadingChange={onImageUploadingChange}
					onPick={onReceiptFileChange}
					disabled={saving}
				/>
				{receiptFile && isNewExpense && (
					<ReceiptReading
						key={`${receiptFile.name}-${receiptFile.size}-${receiptFile.lastModified}`}
						file={receiptFile}
						currency={currency}
						current={{
							amountStr: form.amountStr,
							description: form.description,
							occurredOn: extras.occurredOn,
							datePicked: extras.pickedOccurredOn !== null,
						}}
						uploading={imageUploading}
						disabled={saving}
						onApply={({ amountCents, description, occurredOn }) => {
							if (amountCents) {
								form.setAmountStr(formatAmountInput(amountCents, currency, locale));
								onClear('amount');
								onClear('splits');
							}
							if (description) {
								form.setDescription(description);
								onClear('description');
							}
							if (occurredOn) {
								extras.setOccurredOn(occurredOn);
								onClear('date');
							}
						}}
					/>
				)}
				{savesTemplate && (
					<RepeatRow
						months={form.recurringIntervalMonths}
						onChange={(months) => months && form.setRecurringIntervalMonths(months)}
						day={undefined}
						disabled={saving}
					/>
				)}
				{/* An expense already entered may be a fixed cost already, which it cannot tell. */}
				{isNewExpense && (
					<RepeatRow
						months={form.repeatMonths}
						onChange={form.setRepeatMonths}
						// Untouched, the flat books it now, which can be another day than on this device.
						day={
							extras.occurredOn === todayInputValue()
								? dayKeyOf(new Date(), wg.timeZone)
								: extras.occurredOn
						}
						disabled={saving}
					/>
				)}
			</div>
			{formError && (
				<SaveErrorAlert
					ref={formErrorRef}
					error={message(formError)}
					conflict={form.conflictExpenseId !== null}
					onReloadServerVersion={onReloadServerVersion}
					onKeepDraft={onKeepDraft}
				/>
			)}
		</div>
	);
}
