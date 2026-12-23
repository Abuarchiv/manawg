import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { ThingPhoto } from '@/components/ui/thing';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ExpenseScope } from '@/features/expenses/expense-filter';
import { cn } from '@/shared/lib/cn';

/**
 * The search takes the top of the page, right below the header, and the field stays there while the
 * results scroll: the keyboard covers the lower half.
 */
export function LedgerSearch({
	query,
	onQueryChange,
	scope,
	onScopeChange,
	empty,
	onClose,
}: {
	query: string;
	onQueryChange: (query: string) => void;
	scope: ExpenseScope;
	onScopeChange: (scope: ExpenseScope) => void;
	/** Nothing in the ledger matches. */
	empty: boolean;
	onClose: () => void;
}) {
	const t = useTranslations('expenses.history');
	const fieldRef = useRef<HTMLInputElement>(null);
	const words = query.trim();
	return (
		<>
			{/* The strip above it closes the gap to the header, where results would show through. */}
			<div className="sticky top-[calc(env(safe-area-inset-top,0px)+var(--banner-stack-height,0px)+var(--app-header-height,3.625rem))] z-10 -mx-5 flex items-center gap-2 bg-background px-5 pt-1 pb-2 before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-background">
				<InputGroup className="min-w-0 flex-1 rounded-full border-transparent bg-secondary">
					<InputGroupAddon align="inline-start">
						<Search aria-hidden />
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
					<X aria-hidden />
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
			{/* Always there, so that a screen reader hears the change. */}
			<output
				className={cn(
					empty
						? 'flex flex-col items-center gap-3 pt-3 text-center text-xl font-bold text-balance [overflow-wrap:anywhere]'
						: 'sr-only',
				)}
			>
				{empty && (
					<>
						<ThingPhoto thing="receipt" box={132} />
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
						else onScopeChange('all');
						fieldRef.current?.focus();
					}}
				>
					{t(words ? 'clearSearch' : 'showAll')}
				</Button>
			)}
		</>
	);
}
