import { useTranslations } from 'next-intl';
import { useId, useRef, useState } from 'react';
import { FieldError } from '@/components/ui/field';
import { ChevronDownIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { DESCRIPTION_MAX_LENGTH } from '@/features/expenses/expense-constants';
import { CategoryPicker } from './CategoryPicker';

interface DescriptionFieldProps {
	id: string;
	value: string;
	onChange: (value: string) => void;
	category: ExpenseCategory;
	onCategoryChange: (value: ExpenseCategory) => void;
	/** An example of what to write, if the general one does not fit. */
	placeholder?: string;
	error: string | undefined;
	disabled: boolean;
	enterKeyHint: 'next' | 'done';
	onEnter: () => void;
}

/** What it was for, and the category that follows from it; the pill opens the others. */
export function DescriptionField({
	id,
	value,
	onChange,
	category,
	onCategoryChange,
	placeholder,
	error,
	disabled,
	enterKeyHint,
	onEnter,
}: DescriptionFieldProps) {
	const t = useTranslations('expenses-form.fields');
	const tCategories = useTranslations('expenses.categories');
	const [choosing, setChoosing] = useState(false);
	const pickerId = useId();
	const pillRef = useRef<HTMLButtonElement>(null);
	return (
		<div className="flex flex-col gap-2">
			<div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 max-[350px]:gap-x-2 rounded-2xl bg-secondary py-2.5 pr-2.5 pl-4 @max-[16rem]:pl-2.5 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input[aria-invalid=true]]:ring-2 has-[input[aria-invalid=true]]:ring-destructive">
				<div className="min-w-[min(100%,7rem)] flex-1 max-[350px]:min-w-[min(100%,6.5rem)]">
					<label htmlFor={id} className="block text-meta font-medium text-muted-foreground">
						{t('description')}
					</label>
					<Input
						id={id}
						value={value}
						maxLength={DESCRIPTION_MAX_LENGTH}
						onChange={(event) => onChange(event.target.value)}
						placeholder={placeholder ?? t('descriptionPlaceholder')}
						disabled={disabled}
						enterKeyHint={enterKeyHint}
						onKeyDown={(event) => {
							if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
							event.preventDefault();
							onEnter();
						}}
						aria-invalid={error ? true : undefined}
						aria-describedby={error ? `${id}-error` : undefined}
						className="h-7 scroll-my-5 rounded-none border-0 outline-none! bg-transparent px-0 text-lg text-ellipsis font-semibold max-[350px]:text-base placeholder:font-medium focus-visible:ring-0 disabled:bg-transparent disabled:opacity-100 aria-invalid:ring-0"
					/>
				</div>
				<button
					ref={pillRef}
					type="button"
					tabIndex={0}
					aria-label={`${t('category')}: ${tCategories(category)}`}
					aria-expanded={choosing}
					aria-controls={choosing ? pickerId : undefined}
					disabled={disabled}
					onClick={() => setChoosing(!choosing)}
					className="flex min-h-11 max-w-40 shrink-0 items-center gap-2 rounded-lg pl-2 text-left text-body leading-tight font-semibold text-balance outline-none hyphens-auto max-[350px]:text-sm focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50 motion-safe:transition-transform motion-safe:active:scale-95"
				>
					{tCategories(category)}
					<ChevronDownIcon
						aria-hidden
						className="size-4 shrink-0 text-muted-foreground"
						strokeWidth={2.5}
					/>
				</button>
			</div>
			{error && <FieldError id={`${id}-error`}>{error}</FieldError>}
			{choosing && (
				<CategoryPicker
					id={pickerId}
					value={category}
					onChange={onCategoryChange}
					onPicked={() => {
						setChoosing(false);
						pillRef.current?.focus();
					}}
					disabled={disabled}
				/>
			)}
		</div>
	);
}
