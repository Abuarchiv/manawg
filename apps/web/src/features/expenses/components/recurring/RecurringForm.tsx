'use client';

import { CalendarDays, CreditCard, Repeat2, Shapes } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelectOption } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatEuroCents } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { BigAmountInput } from '@/features/expenses/components/recurring/BigAmountInput';
import { RecurringSplitFields } from '@/features/expenses/components/recurring/RecurringSplitFields';
import { ROW_FOCUS, SelectRow } from '@/features/expenses/components/recurring/SelectRow';
import { EXPENSE_CATEGORIES } from '@/features/expenses/expense-categories';
import {
	DESCRIPTION_MAX_LENGTH,
	RECURRING_INTERVAL_OPTIONS,
} from '@/features/expenses/expense-constants';
import type { MemberOption } from '@/features/expenses/expense-types';
import { useRecurringForm } from '@/features/expenses/hooks/use-recurring-form';
import type { RecurringFormValues } from '@/features/expenses/recurring-form-model';
import { useMessage } from '@/shared/i18n/message';

const INTERVALS: number[] = RECURRING_INTERVAL_OPTIONS.map((option) => option.value);

interface RecurringFormProps {
	members: MemberOption[];
	/** The saved entry when editing; a new one otherwise. */
	initial?: RecurringFormValues | undefined;
	defaultPaidByMemberId: string;
	submitting: boolean;
	saveError?: string | null | undefined;
	onSubmit: (values: RecurringFormValues) => void;
}

/** Amount first, then what it is for; everything with a sensible default follows as rows. */
export function RecurringForm({
	members,
	initial,
	defaultPaidByMemberId,
	submitting,
	saveError,
	onSubmit,
}: RecurringFormProps) {
	const t = useTranslations('expenses-recurring.form');
	const tCategories = useTranslations('expenses.categories');
	const tFields = useTranslations('expenses-form.fields');
	const message = useMessage();
	const locale = useLocale();
	const { identity } = useWg();
	const form = useRecurringForm({ members, initial, defaultPaidByMemberId, onSubmit });
	const { split, amountCents, intervalMonths } = form;
	const payer = members.find((member) => member.id === form.paidByMemberId);
	const perPerson =
		split.mode === 'equal' && split.preview && split.preview.length > 1 && amountCents !== null
			? t('perPerson', {
					amount: formatEuroCents(Math.round(amountCents / split.preview.length), 'EUR', {
						locale,
					}),
				})
			: null;
	const footerError = form.formError ? message(form.formError) : saveError;
	return (
		<form ref={form.formRef} onSubmit={form.handleSubmit} noValidate className="flex flex-col">
			<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pb-4">
				<BigAmountInput
					id="recurring-amount"
					label={t('amount')}
					value={form.amountStr}
					onChange={form.changeAmount}
					note={perPerson}
					error={form.amountError ? message(form.amountError) : null}
					disabled={submitting}
				/>
				<div className="flex flex-col gap-1.5">
					<div className="@container flex min-w-0 items-center gap-3 rounded-xl bg-secondary px-[16px] py-2.5 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input[aria-invalid=true]]:ring-2 has-[input[aria-invalid=true]]:ring-destructive">
						<div className="min-w-0 flex-1">
							<FieldLabel
								htmlFor="recurring-description"
								className="text-meta font-medium text-muted-foreground"
							>
								{t('description')}
							</FieldLabel>
							<Input
								id="recurring-description"
								value={form.description}
								maxLength={DESCRIPTION_MAX_LENGTH}
								onChange={(event) => form.setDescription(event.target.value)}
								placeholder={t('descriptionPlaceholder')}
								disabled={submitting}
								enterKeyHint="next"
								className="h-8 rounded-none border-0 bg-transparent px-0 font-semibold placeholder:font-medium focus-visible:ring-0 disabled:bg-transparent disabled:opacity-100 aria-invalid:ring-0"
								aria-invalid={Boolean(form.descriptionError)}
								aria-describedby={form.descriptionError ? 'recurring-description-error' : undefined}
							/>
						</div>
						{/* The picture this entry will have in the list; large text needs the room. */}
						<ThingPhoto
							thing={expensePicture(form.description, form.category)}
							box={48}
							className="hidden @[14rem]:block"
						/>
					</div>
					<FieldError id="recurring-description-error">
						{form.descriptionError && message(form.descriptionError)}
					</FieldError>
				</div>
				<div>
					<SelectRow
						id="recurring-interval"
						icon={Repeat2}
						label={t('interval')}
						display={t('every', { months: intervalMonths })}
						value={intervalMonths}
						onChange={(value) => form.setIntervalMonths(Number(value))}
						disabled={submitting}
					>
						{(INTERVALS.includes(intervalMonths) ? INTERVALS : [intervalMonths, ...INTERVALS]).map(
							(months) => (
								<NativeSelectOption key={months} value={months}>
									{t('every', { months })}
								</NativeSelectOption>
							),
						)}
					</SelectRow>
					<DetailRow
						icon={CalendarDays}
						label={
							<label htmlFor="recurring-next-due">{initial ? t('nextDue') : t('firstDue')}</label>
						}
						className={ROW_FOCUS}
					>
						<Input
							id="recurring-next-due"
							type="date"
							value={form.nextDueAt}
							onChange={(event) => form.setNextDueAt(event.target.value)}
							// Not disabled: WebKit would grey the date out while saving.
							readOnly={submitting}
							required
							aria-invalid={Boolean(form.nextDueError)}
							aria-describedby={form.nextDueError ? 'recurring-next-due-error' : undefined}
							className="h-9 w-auto rounded-none border-0 bg-transparent px-0 text-right font-semibold focus-visible:ring-0 aria-invalid:text-destructive-text aria-invalid:ring-0"
						/>
					</DetailRow>
					{(form.missedBookings > 0 || form.nextDueError) && (
						<div className="border-b border-border py-2">
							{form.missedBookings > 0 && (
								<FieldDescription>
									{t('missedBookings', { count: form.missedBookings })}
								</FieldDescription>
							)}
							<FieldError id="recurring-next-due-error">
								{form.nextDueError && message(form.nextDueError)}
							</FieldError>
						</div>
					)}
					<SelectRow
						id="recurring-paid-by"
						icon={CreditCard}
						label={t('paidBy')}
						display={
							<>
								{payer && <MemberAvatar name={payer.name} size={28} />}
								<span className="min-w-0 break-words">
									{form.paidByMemberId === identity.memberId ? t('you') : payer?.name}
								</span>
							</>
						}
						value={form.paidByMemberId}
						onChange={form.setPaidByMemberId}
						disabled={submitting}
					>
						{form.payers.map((member) => (
							<NativeSelectOption key={member.id} value={member.id}>
								{member.name}
							</NativeSelectOption>
						))}
					</SelectRow>
					<SelectRow
						id="recurring-category"
						icon={Shapes}
						label={tFields('category')}
						display={tCategories(form.category)}
						value={form.category}
						onChange={(value) => {
							const next = EXPENSE_CATEGORIES.find((code) => code === value);
							if (next) form.setCategory(next);
						}}
						disabled={submitting}
					>
						{EXPENSE_CATEGORIES.map((code) => (
							<NativeSelectOption key={code} value={code}>
								{tCategories(code)}
							</NativeSelectOption>
						))}
					</SelectRow>
					<RecurringSplitFields split={split} amountCents={amountCents} disabled={submitting} />
				</div>
			</div>
			<div className="flex shrink-0 flex-col gap-3 px-5 pt-3 pb-[max(1.25rem,var(--safe-area-bottom))]">
				{footerError && (
					<Alert variant="destructive">
						<AlertDescription>{footerError}</AlertDescription>
					</Alert>
				)}
				<Button type="submit" size="lg" className="w-full" disabled={submitting}>
					{submitting && <Spinner data-icon="inline-start" aria-hidden />}
					{initial ? t('save') : t('create')}
				</Button>
			</div>
		</form>
	);
}
