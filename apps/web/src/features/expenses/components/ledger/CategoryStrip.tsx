'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
import { cn } from '@/shared/lib/cn';
import { CATEGORY_GROUNDS, CATEGORY_THINGS } from './expense-picture';

/** The fallback comes first: a new expense starts on it. */
const STRIP = [...EXPENSE_CATEGORIES].sort((a, b) => Number(b === 'other') - Number(a === 'other'));

/** The categories as pictures to swipe through; native radios bring the arrow keys along. */
export function CategoryStrip({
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
	const stripRef = useRef<HTMLDivElement>(null);
	// The category follows a known description, so the chosen one can lie outside the strip.
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs when another category is chosen
	useEffect(() => {
		const strip = stripRef.current;
		const chosen = strip?.querySelector('input:checked')?.parentElement;
		if (!strip || !chosen) return;
		const frame = strip.getBoundingClientRect();
		const tile = chosen.getBoundingClientRect();
		if (tile.left >= frame.left && tile.right <= frame.right) return;
		strip.scrollLeft += tile.left - frame.left - (frame.width - tile.width) / 2;
	}, [value]);
	return (
		<div
			ref={stripRef}
			id={id}
			role="radiogroup"
			aria-label={t('category')}
			data-base-ui-swipe-ignore="x"
			className="-mx-5 flex shrink-0 animate-in gap-1 overflow-x-auto px-5 py-1 duration-200 [scrollbar-width:none] fade-in-0 slide-in-from-top-2"
		>
			{STRIP.map((code) => (
				<label
					key={code}
					className="group/tile relative flex w-21 shrink-0 cursor-pointer flex-col items-center gap-1.5 text-center select-none has-disabled:cursor-default has-disabled:opacity-50 motion-safe:transition-transform motion-safe:active:scale-95"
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
							'relative flex size-[68px] items-center justify-center rounded-full ring-transparent ring-inset transition-[background-color,box-shadow] duration-200',
							'group-has-checked/tile:ring-[2.5px] group-has-checked/tile:ring-foreground peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
							CATEGORY_GROUNDS[code],
						)}
					>
						<ThingPhoto
							thing={CATEGORY_THINGS[code]}
							box={50}
							className="transition-[scale] duration-300 ease-[cubic-bezier(0.3,1.8,0.5,1)] group-has-checked/tile:scale-120"
						/>
					</span>
					<span className="w-full text-xs text-muted-foreground hyphens-auto [-webkit-hyphenate-limit-before:5] [hyphenate-limit-chars:auto_5] [overflow-wrap:break-word] group-has-checked/tile:font-semibold group-has-checked/tile:text-foreground">
						{tCategories(code)}
					</span>
				</label>
			))}
		</div>
	);
}
