'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
import { cn } from '@/shared/lib/cn';
import { CATEGORY_THINGS } from './expense-picture';

/** The fallback comes first: a new expense starts on it. */
const ORDER = [...EXPENSE_CATEGORIES].sort((a, b) => Number(b === 'other') - Number(a === 'other'));

/** The categories as pictures, all in sight; native radios bring the arrow keys along. */
export function CategoryPicker({
	id,
	value,
	onChange,
	onPicked,
	disabled,
}: {
	id: string;
	value: ExpenseCategory;
	onChange: (value: ExpenseCategory) => void;
	/** After a tap; the arrow keys only move the choice. */
	onPicked: () => void;
	disabled: boolean;
}) {
	const t = useTranslations('expenses-form.fields');
	const tCategories = useTranslations('expenses.categories');
	const name = useId();
	return (
		<div
			id={id}
			role="radiogroup"
			aria-label={t('category')}
			className="grid shrink-0 animate-in grid-cols-3 gap-x-1 gap-y-3 py-1 duration-200 fade-in-0 slide-in-from-top-2"
		>
			{ORDER.map((code) => (
				<label
					key={code}
					className="group/tile relative flex min-w-0 cursor-pointer flex-col items-center gap-1.5 text-center select-none has-disabled:cursor-default has-disabled:opacity-50 motion-safe:transition-transform motion-safe:active:scale-95"
				>
					<input
						type="radio"
						name={name}
						value={code}
						checked={code === value}
						disabled={disabled}
						onChange={() => onChange(code)}
						// A tap on the chosen one fires no change event, but it still is a choice.
						onClick={(event) => {
							onChange(code);
							if (event.detail > 0) onPicked();
						}}
						className="peer absolute inset-0 z-1 size-full cursor-[inherit] opacity-0"
					/>
					<span
						className={cn(
							'relative flex size-18 items-center justify-center rounded-full ring-transparent ring-inset transition-[background-color,box-shadow] duration-200',
							'group-has-checked/tile:ring-[2.5px] group-has-checked/tile:ring-foreground peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
							'bg-secondary',
						)}
					>
						<ThingPhoto
							thing={CATEGORY_THINGS[code]}
							box={50}
							className="transition-[scale] duration-300 ease-[cubic-bezier(0.3,1.8,0.5,1)] group-has-checked/tile:scale-120"
						/>
					</span>
					<span className="w-full text-xs text-muted-foreground hyphens-auto [hyphenate-limit-chars:auto_5] [overflow-wrap:break-word] group-has-checked/tile:font-semibold group-has-checked/tile:text-foreground">
						{tCategories(code)}
					</span>
				</label>
			))}
		</div>
	);
}
