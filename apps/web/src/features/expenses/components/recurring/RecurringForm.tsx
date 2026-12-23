'use client';

import { CalendarDays, CreditCard, SlidersHorizontal, Tag } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelectOption } from '@/components/ui/native-select';
import { ThingPhoto } from '@/components/ui/thing';
import { DayRow } from '@/components/wg/DayRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { SubmitButton } from '@/components/wg/SubmitButton';
import { useWg } from '@/components/wg/WgContextProvider';
import {
	CATEGORY_GROUNDS,
	expensePicture,
} from '@/features/expenses/components/ledger/expense-picture';
import {
	AMOUNT_ID,
	CATEGORY_INKS,
	RecurringHead,
} from '@/features/expenses/components/recurring/RecurringHead';
import { RecurringSplitFields } from '@/features/expenses/components/recurring/RecurringSplitFields';
import { SelectRow } from '@/features/expenses/components/recurring/SelectRow';
import { EXPENSE_CATEGORIES } from '@/features/expenses/expense-categories';
import {
	DESCRIPTION_MAX_LENGTH,
	RECURRING_INTERVAL_OPTIONS,
} from '@/features/expenses/expense-constants';
import type { MemberOption } from '@/features/expenses/expense-types';
import { missingFields } from '@/features/expenses/hooks/expense-submit-validation';
import { useRecurringForm } from '@/features/expenses/hooks/use-recurring-form';
import type { RecurringFormValues } from '@/features/expenses/recurring-form-model';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { useKeyboardOpen } from '@/shared/lib/use-keyboard-open';

const INTERVALS: number[] = RECURRING_INTERVAL_OPTIONS.map((option) => option.value);
const DESCRIPTION_ID = 'recurring-description';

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
	const tModal = useTranslations('expenses-recurring.modal');
	const tCategories = useTranslations('expenses.categories');
	const tFields = useTranslations('expenses-form.fields');
	const message = useMessage();
	const locale = useLocale();
	const { identity } = useWg();
	const form = useRecurringForm({ members, initial, defaultPaidByMemberId, onSubmit });
	const { split, intervalMonths } = form;
	const payer = members.find((member) => member.id === form.paidByMemberId);
	const thing = expensePicture(form.description, form.category);
	// A failed attempt is history once the next one runs.
	const footerError = form.formError ? message(form.formError) : !submitting && saveError;
	const keyboardOpen = useKeyboardOpen();
	const headRef = useRef<HTMLDivElement>(null);
	// From the top, amount and description are both above the keyboard; a share is further down.
	useEffect(() => {
		if (!keyboardOpen) return;
		headRef.current?.scrollIntoView({ block: 'nearest' });
		document.activeElement?.scrollIntoView({ block: 'nearest' });
	}, [keyboardOpen]);
	/** Enter goes to the other of the two required fields while it is empty, then saves. */
	function onEnter(otherId: string, otherText: string): void {
		if (otherText.trim()) form.formRef.current?.requestSubmit();
		else document.getElementById(otherId)?.focus();
	}
	return (
		<form
			ref={form.formRef}
			onSubmit={form.handleSubmit}
			noValidate
			className={cn(
				// With large text the bar and the foot would leave no room between them: all of it scrolls.
				'flex flex-col @max-[16rem]:overflow-y-auto bg-[radial-gradient(20rem_13rem_at_78%_11rem,rgb(255_255_255/0.6),transparent)] transition-colors duration-300 dark:bg-[repeating-linear-gradient(146deg,transparent_0_4rem,rgb(255_255_255/0.04)_6rem_8rem,transparent_10rem),linear-gradient(160deg,rgb(0_0_0/0.2),oklch(from_currentColor_0.72_0.11_h/0.28)_24rem)]',
				CATEGORY_GROUNDS[form.category],
				CATEGORY_INKS[form.category],
			)}
		>
			{/* Room for the handle, which lies on the ground. */}
			<div className="shrink-0 pt-3 [--secondary:rgb(255_255_255/0.6)] dark:[--secondary:rgb(255_255_255/0.14)]">
				<SheetBar title={tModal(initial ? 'editTitle' : 'createTitle')} />
			</div>
			<div className="flex min-h-0 flex-1 @max-[16rem]:flex-none @max-[16rem]:overflow-visible @max-[16rem]:mask-none scroll-pt-3 scroll-pb-4 flex-col overflow-y-auto overscroll-contain [mask-image:linear-gradient(transparent,#000_0.75rem)]">
				<RecurringHead
					ref={headRef}
					form={form}
					disabled={submitting}
					compact={keyboardOpen}
					onEnter={() => onEnter(DESCRIPTION_ID, form.description)}
				/>
				{/* The shadow keeps the ground white when the scroll area bounces at its end. */}
				<div
					className={cn(
						'relative -mt-7 flex flex-1 flex-col gap-4 rounded-t-[1.75rem] bg-popover px-5 pb-4 text-foreground shadow-[0_12rem_0_var(--popover)]',
						keyboardOpen ? 'pt-3' : 'pt-5.5',
					)}
				>
					<div className="flex flex-col gap-1.5">
						<div
							className={cn(
								'@container flex min-w-0 items-center gap-3 rounded-2xl bg-secondary px-[min(1rem,4vw)] py-1.5 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input[aria-invalid=true]]:ring-2 has-[input[aria-invalid=true]]:ring-destructive',
								keyboardOpen ? 'min-h-17' : 'min-h-[76px]',
							)}
						>
							<div className="min-w-0 flex-1">
								<FieldLabel
									htmlFor={DESCRIPTION_ID}
									className="text-meta font-medium text-muted-foreground hyphens-auto"
								>
									{t('description')}
								</FieldLabel>
								<Input
									id={DESCRIPTION_ID}
									value={form.description}
									maxLength={DESCRIPTION_MAX_LENGTH}
									onChange={(event) => form.setDescription(event.target.value)}
									placeholder={t(`descriptionPlaceholder.${form.category}`)}
									disabled={submitting}
									enterKeyHint={form.amountStr.trim() ? 'done' : 'next'}
									onKeyDown={(event) => {
										if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
										event.preventDefault();
										onEnter(AMOUNT_ID, form.amountStr);
									}}
									className="h-8 scroll-mt-9 not-forced-colors:outline-none! rounded-none border-0 bg-transparent px-0 font-semibold text-ellipsis placeholder:font-medium focus-visible:ring-0 disabled:bg-transparent disabled:opacity-100 aria-invalid:ring-0"
									aria-invalid={Boolean(form.descriptionError)}
									aria-describedby={form.descriptionError ? `${DESCRIPTION_ID}-error` : undefined}
								/>
							</div>
							{/* The picture this entry will have in the list; large text needs the room. */}
							<ThingPhoto
								// Without a key the last picture would stay until the next one is loaded.
								key={thing}
								thing={thing}
								box={56}
								className="hidden animate-in duration-200 fade-in-0 @[14rem]:block"
							/>
						</div>
						<FieldError id={`${DESCRIPTION_ID}-error`}>
							{form.descriptionError && message(form.descriptionError)}
						</FieldError>
					</div>
					<div>
						<SelectRow
							id="recurring-interval"
							icon={SlidersHorizontal}
							label={t('interval')}
							display={t('every', { months: intervalMonths })}
							value={intervalMonths}
							onChange={(value) => form.setIntervalMonths(Number(value))}
							disabled={submitting}
						>
							{(INTERVALS.includes(intervalMonths)
								? INTERVALS
								: [intervalMonths, ...INTERVALS]
							).map((months) => (
								<NativeSelectOption key={months} value={months}>
									{t('every', { months })}
								</NativeSelectOption>
							))}
						</SelectRow>
						<DayRow
							id="recurring-next-due"
							icon={CalendarDays}
							label={initial ? t('nextDue') : t('firstDue')}
							value={form.nextDueAt}
							empty={t('dueEmpty')}
							onChange={form.setNextDueAt}
							// Not disabled: WebKit would grey the date out while saving.
							readOnly={submitting}
							required
							errorId={form.nextDueError ? 'recurring-next-due-error' : undefined}
						/>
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
							icon={Tag}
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
						<RecurringSplitFields
							split={split}
							amountCents={form.amountCents}
							disabled={submitting}
						/>
					</div>
				</div>
			</div>
			<div
				className={cn(
					// Rows run out softly above the foot, so it shows that there is more.
					'relative flex shrink-0 flex-col gap-3 bg-popover px-5 pt-2 text-foreground before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-popover',
					// The keyboard covers the safe area, so more of the form stays visible.
					keyboardOpen ? 'pb-2' : 'pb-[max(1.25rem,var(--safe-area-bottom))]',
				)}
			>
				{footerError && (
					<Alert variant="destructive">
						<AlertDescription>{footerError}</AlertDescription>
					</Alert>
				)}
				<SubmitButton
					missing={missingFields(
						{ amountText: form.amountStr, description: form.description },
						split.preview,
						locale,
					)}
					pending={submitting}
				>
					{initial ? t('save') : t('create')}
				</SubmitButton>
			</div>
		</form>
	);
}
