'use client';

import { Check, Plus, ReceiptText, Repeat2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type Dispatch, type SetStateAction, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { ImageUploader } from '@/components/wg/ImageUploader';
import {
	RECURRING_INTERVAL_OPTIONS,
	recurringIntervalOption,
} from '@/features/expenses/expense-constants';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { FormDisclosure } from './FormDisclosure';

interface ExpenseExtrasProps {
	shareCode: string;
	imageUrl: string | null;
	setImageUrl: Dispatch<SetStateAction<string | null>>;
	recurringIntervalMonths: number;
	setRecurringIntervalMonths: Dispatch<SetStateAction<number>>;
	editingRecurringExpense: RecurringExpense | null;
	isEditingQueuedExpense: boolean;
	isEditingQueuedRecurring: boolean;
	onSaveRecurringTemplate: () => void;
	/** Number of known templates: if it grows while saving, the save succeeded. */
	recurringTemplateCount: number;
	formSaving: boolean;
	onImageUploadingChange: (uploading: boolean) => void;
}

/** Optional parts of an expense: the receipt image and the recurring template. */
export function ExpenseExtras({
	shareCode,
	imageUrl,
	setImageUrl,
	recurringIntervalMonths,
	setRecurringIntervalMonths,
	editingRecurringExpense,
	isEditingQueuedExpense,
	isEditingQueuedRecurring,
	onSaveRecurringTemplate,
	recurringTemplateCount,
	formSaving,
	onImageUploadingChange,
}: ExpenseExtrasProps) {
	const t = useTranslations('expenses-form.extras');
	const message = useMessage();
	const [showRecurring, setShowRecurring] = useState(false);
	const [showReceipt, setShowReceipt] = useState(Boolean(imageUrl));
	const [templateSaved, setTemplateSaved] = useState(false);
	const templateCountAtStart = useRef(recurringTemplateCount);
	const wasSavingTemplate = useRef(false);
	// Only a click on the template button makes a save a template save; the main submit shares `formSaving`.
	const templateRequested = useRef(false);
	const [templateSaving, setTemplateSaving] = useState(false);
	// The form scrolls and a toast would sit far from the button, so a line right at the button confirms instead.
	useEffect(() => {
		if (formSaving) {
			if (!wasSavingTemplate.current) templateCountAtStart.current = recurringTemplateCount;
			wasSavingTemplate.current = true;
			setTemplateSaved(false);
			return;
		}
		if (!wasSavingTemplate.current) return;
		wasSavingTemplate.current = false;
		const wasTemplateSave = templateRequested.current;
		templateRequested.current = false;
		setTemplateSaving(false);
		if (wasTemplateSave && recurringTemplateCount > templateCountAtStart.current) {
			setTemplateSaved(true);
		}
	}, [formSaving, recurringTemplateCount]);
	// A click that fails validation never starts a save; drop the request so it cannot mark a later submit.
	useEffect(() => {
		if (!templateSaving || formSaving) return;
		templateRequested.current = false;
		setTemplateSaving(false);
	}, [templateSaving, formSaving]);
	useEffect(() => {
		if (!templateSaved) return;
		const timer = window.setTimeout(() => setTemplateSaved(false), 6000);
		return () => window.clearTimeout(timer);
	}, [templateSaved]);
	const templateFixed = editingRecurringExpense !== null || isEditingQueuedRecurring;
	return (
		<>
			<FormDisclosure
				icon={ReceiptText}
				label={t('receipt')}
				value={
					<span className="flex items-center gap-1.5">
						{imageUrl ? (
							<Check aria-hidden strokeWidth={3} className="size-4 text-settled" />
						) : (
							<Plus aria-hidden className="size-4.5" />
						)}
						{t(imageUrl ? 'attached' : 'addReceipt')}
					</span>
				}
				plain
				open={showReceipt}
				onOpenChange={setShowReceipt}
				disabled={formSaving}
			>
				<ImageUploader
					shareCode={shareCode}
					purpose="expense"
					value={imageUrl}
					onChange={setImageUrl}
					disabled={formSaving}
					imageLabel={t('receipt')}
					onUploadingChange={onImageUploadingChange}
				/>
			</FormDisclosure>
			<FormDisclosure
				icon={Repeat2}
				label={t('template')}
				open={showRecurring || templateFixed}
				onOpenChange={setShowRecurring}
				disabled={formSaving || templateFixed}
			>
				<div className="flex flex-col gap-3">
					<Field>
						<FieldLabel htmlFor="expense-interval">{t('repeat')}</FieldLabel>
						<NativeSelect
							id="expense-interval"
							value={recurringIntervalMonths}
							onChange={(event) => setRecurringIntervalMonths(Number(event.target.value))}
							disabled={formSaving}
							className="w-full"
						>
							{RECURRING_INTERVAL_OPTIONS.map(({ value }) => (
								<NativeSelectOption key={value} value={value}>
									{message(recurringIntervalOption(value))}
								</NativeSelectOption>
							))}
						</NativeSelect>
						<FieldDescription>{t('templateHint')}</FieldDescription>
					</Field>
					{!isEditingQueuedExpense && !templateFixed && (
						<Button
							type="button"
							variant="secondary"
							onClick={() => {
								templateRequested.current = true;
								setTemplateSaving(true);
								onSaveRecurringTemplate();
							}}
							disabled={formSaving}
						>
							{templateSaving && <Spinner data-icon="inline-start" aria-hidden />}
							{t('saveAsTemplate')}
						</Button>
					)}
					<output className={cn('flex items-center gap-1.5 text-sm', !templateSaved && 'sr-only')}>
						{templateSaved && (
							<>
								<Check className="size-4 shrink-0" aria-hidden />
								{t('templateSaved')}
							</>
						)}
					</output>
				</div>
			</FormDisclosure>
		</>
	);
}
