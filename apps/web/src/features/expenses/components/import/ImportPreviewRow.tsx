'use client';

import { useLocale, useTranslations } from 'next-intl';
import { memo } from 'react';
import { Checkbox } from '@/components/animate-ui/components/base/checkbox';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { importCategory } from '@/features/expenses/expense-default-category';
import {
	describeParsedExpenseWarning,
	type ParsedExpense,
} from '@/features/expenses/import-parsers';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { formatImportDate } from './import-date';

export interface ImportPerson {
	id: string;
	name: string;
}

interface ImportPreviewRowProps {
	index: number;
	expense: ParsedExpense;
	/** The flatmate behind a name of the file, or the name itself while it is open. */
	resolvePerson: (parsedName: string) => ImportPerson;
	skipped: boolean;
	disabled: boolean;
	onToggle: (index: number) => void;
}

/** One expense of the file as it will be saved; the check mark takes it out of the import. */
export const ImportPreviewRow = memo(function ImportPreviewRow({
	index,
	expense,
	resolvePerson,
	skipped,
	disabled,
	onToggle,
}: ImportPreviewRowProps) {
	const t = useTranslations('expenses-import.preview');
	const tCategories = useTranslations('expenses.categories');
	const renderMessage = useMessage();
	const locale = useLocale();
	const money = (cents: number) => formatEuroCents(cents, 'EUR', { locale });
	const payer = resolvePerson(expense.paidByName).name;
	const id = `import-entry-${index}`;
	// What the commit will store; "other" says nothing, so it is left out.
	const category = importCategory(expense.description, locale);
	// Two names of the file can be the same flatmate, who then gets both shares.
	const shareOf = new Map<string, { name: string; cents: number }>();
	for (const split of expense.splits) {
		const { id: personId, name } = resolvePerson(split.memberName);
		const before = shareOf.get(personId)?.cents ?? 0;
		shareOf.set(personId, { name, cents: before + split.amountCents });
	}
	const shares = [...shareOf.values()].map((share) => share.cents);
	// Rounding leaves equal shares one cent apart.
	const equal = shares.length > 1 && Math.max(...shares) - Math.min(...shares) <= 1;
	return (
		<li className="flex min-w-0 gap-3.5 py-3 [contain-intrinsic-size:auto_6rem] [content-visibility:auto]">
			<span className="relative flex size-13 shrink-0 items-center justify-center">
				<ThingPhoto
					thing={expensePicture(expense.description, category, locale)}
					box={52}
					className={cn(skipped && 'opacity-50 grayscale')}
				/>
				<MemberAvatar
					name={payer}
					size={20}
					className="absolute -right-1 -bottom-0.5 ring-[2.5px] ring-background"
				/>
			</span>
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				{/* Label instead of div: tapping title or meta toggles the entry. */}
				<label
					htmlFor={id}
					className={cn(
						'flex cursor-pointer flex-wrap items-baseline gap-x-3',
						skipped && 'text-muted-foreground line-through',
					)}
				>
					<span className="min-w-[min(100%,6rem)] flex-1 text-body font-semibold hyphens-auto [overflow-wrap:break-word]">
						{expense.description}
					</span>
					<span className="ml-auto text-body font-semibold whitespace-nowrap">
						{money(expense.amountCents)}
					</span>
				</label>
				<p className="text-meta text-muted-foreground">
					{[
						formatImportDate(expense.date, locale),
						t('paidBy', { name: payer }),
						...(category === 'other' ? [] : [tCategories(category)]),
					].join(', ')}
				</p>
				<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-meta">
					<ul
						aria-label={t('splitAria')}
						className={cn('flex flex-wrap gap-y-1', equal ? '-space-x-1' : 'gap-x-3')}
					>
						{[...shareOf].map(([personId, { name, cents }]) => (
							<li key={personId} className="flex items-center gap-1">
								<MemberAvatar name={name} size={20} className="ring-2 ring-background" />
								<span className="sr-only">{name}</span>
								<span className={cn(equal && 'sr-only')}>{money(cents)}</span>
							</li>
						))}
					</ul>
					{equal && <span aria-hidden>{t('each', { amount: money(shares[0] ?? 0) })}</span>}
				</div>
				{expense.warnings.length > 0 && (
					<p className="text-meta text-pretty">
						{expense.warnings
							.map((code) => renderMessage(describeParsedExpenseWarning(code)))
							.join(' ')}
					</p>
				)}
			</div>
			<Checkbox
				id={id}
				checked={!skipped}
				onCheckedChange={() => onToggle(index)}
				disabled={disabled}
				aria-label={t('entryAria', { number: String(index + 1) })}
				className="relative after:absolute after:-inset-2.5"
			/>
		</li>
	);
});
