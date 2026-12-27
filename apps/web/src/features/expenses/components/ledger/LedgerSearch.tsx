import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { CloseIcon, SearchIcon } from '@/components/ui/icons';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { ThingPhoto } from '@/components/ui/thing';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { ExpenseScope } from '@/features/expenses/expense-filter';
import { cn } from '@/shared/lib/cn';
import { CATEGORY_THINGS } from './expense-picture';

/**
 * The search takes the top of the page, right below the header, and the field stays there while the
 * results scroll: the keyboard covers the lower half.
 */
export function LedgerSearch({
	query,
	onQueryChange,
	scope,
	onScopeChange,
	categories,
	category,
	onCategoryChange,
	empty,
	onClose,
}: {
	query: string;
	onQueryChange: (query: string) => void;
	scope: ExpenseScope;
	onScopeChange: (scope: ExpenseScope) => void;
	/** The categories that occur in the ledger. */
	categories: readonly ExpenseCategory[];
	/** Null shows them all. */
	category: ExpenseCategory | null;
	onCategoryChange: (category: ExpenseCategory | null) => void;
	/** Nothing in the ledger matches. */
	empty: boolean;
	onClose: () => void;
}) {
	const t = useTranslations('expenses.history');
	const tCategories = useTranslations('expenses.categories');
	const fieldRef = useRef<HTMLInputElement>(null);
	const words = query.trim();
	return (
		<>
			{/* The strip above it closes the gap to the header, where results would show through. */}
			<div className="@container sticky top-[calc(env(safe-area-inset-top,0px)+var(--banner-stack-height,0px)+var(--app-header-height,3.625rem))] z-10 -mx-5 flex items-center gap-2 bg-background px-5 pt-1 pb-2 before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-background">
				<InputGroup className="min-w-0 flex-1 rounded-full">
					<InputGroupAddon align="inline-start" className="@max-[16rem]:hidden">
						<SearchIcon aria-hidden />
					</InputGroupAddon>
					<InputGroupInput
						ref={fieldRef}
						type="search"
						// The field opens from the search button: typing goes on at once.
						autoFocus
						value={query}
						onChange={(event) => onQueryChange(event.currentTarget.value)}
						placeholder={t('searchPlaceholder')}
						aria-label={t('searchAria')}
						enterKeyHint="search"
						autoCapitalize="none"
						className="@max-[16rem]:pr-1! @max-[16rem]:pl-3! @max-[16rem]:[&::-webkit-search-cancel-button]:hidden"
					/>
				</InputGroup>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="-mr-1.5"
					aria-label={t('searchClose')}
					onClick={onClose}
				>
					<CloseIcon aria-hidden />
				</Button>
			</div>
			<ToggleGroup
				value={[scope]}
				onValueChange={(values) => {
					const value = values[0];
					if (value === 'all' || value === 'paid' || value === 'involved') onScopeChange(value);
				}}
				className="-mt-1 mb-1.5 flex-wrap gap-1.5"
				aria-label={t('filterAria')}
			>
				{(['all', 'paid', 'involved'] as const).map((value) => (
					<ToggleGroupItem
						key={value}
						value={value}
						aria-label={value === 'all' ? undefined : t(`scope.${value}Aria`)}
						className="max-w-none shrink-0 rounded-full bg-secondary px-4 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
					>
						{t(`scope.${value}`)}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
			{/* While words narrow it down the results come first. A chosen one stays, to be taken back. */}
			{categories.length > 1 && (!words || category) && (
				<ToggleGroup
					value={category ? [category] : []}
					onValueChange={(values) =>
						onCategoryChange(categories.find((code) => code === values[0]) ?? null)
					}
					aria-label={t('categoryAria')}
					data-base-ui-swipe-ignore="x"
					className="-mx-5 w-auto max-w-none flex-nowrap items-start gap-1 overflow-x-auto rounded-none px-5 pb-2 [scrollbar-width:none]"
				>
					{categories.map((code) => (
						<ToggleGroupItem
							key={code}
							value={code}
							className="group/tile h-auto w-18 max-w-none shrink-0 flex-col gap-1 rounded-2xl px-0 py-1 text-xs font-medium text-muted-foreground hover:bg-transparent aria-pressed:bg-transparent aria-pressed:font-semibold aria-pressed:text-foreground"
						>
							<span
								className={cn(
									'flex size-13 items-center justify-center rounded-full ring-foreground ring-inset transition-shadow duration-200 group-aria-pressed/tile:ring-[2.5px]',
									'bg-secondary',
								)}
							>
								<ThingPhoto thing={CATEGORY_THINGS[code]} box={38} />
							</span>
							<span className="w-full text-center leading-tight hyphens-auto [hyphenate-limit-chars:auto_5] [overflow-wrap:break-word]">
								{tCategories(code)}
							</span>
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			)}
			{/* Always there, so that a screen reader hears the change. */}
			<output
				className={cn(
					empty
						? 'flex flex-col items-center gap-3 pt-3 text-center text-2xl font-cut text-balance [overflow-wrap:anywhere]'
						: 'sr-only',
				)}
			>
				{empty && (
					<>
						{/* On a short screen the answer would lie below the fold. */}
						<ThingPhoto thing="receipt" box={132} className="[@media(max-height:40rem)]:hidden" />
						{words ? t('noMatchesFor', { query: words }) : t('noMatches')}
					</>
				)}
			</output>
			{empty && (
				<Button
					type="button"
					variant="secondary"
					className="self-center"
					onClick={() => {
						if (words) onQueryChange('');
						else {
							onScopeChange('all');
							onCategoryChange(null);
						}
						fieldRef.current?.focus();
					}}
				>
					{t(words ? 'clearSearch' : 'showAll')}
				</Button>
			)}
		</>
	);
}
