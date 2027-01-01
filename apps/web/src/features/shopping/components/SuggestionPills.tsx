import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@/components/ui/icons';
import type { NameMatch } from '@/features/shopping/shopping-history';
import { GroceryPhoto } from './GroceryPhoto';

/** One line of things to add with a tap while typing; it scrolls sideways above the input. */
export function SuggestionPills({
	entries,
	onAdd,
}: {
	entries: readonly NameMatch[];
	onAdd: (name: string, quantity: string | null) => void;
}) {
	const t = useTranslations('shopping.suggestions');
	return (
		<ul
			aria-label={t('staples')}
			className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-200"
		>
			{entries.map(({ name, quantity }) => (
				<li key={name} className="shrink-0">
					<Button
						type="button"
						variant="outline"
						// The keyboard stays open while several things are added in a row.
						onMouseDown={(event) => event.preventDefault()}
						onClick={(event) => {
							// Reached with Tab, it has the focus and leaves the list.
							if (document.activeElement === event.currentTarget) {
								document.getElementById('shopping-name')?.focus();
							}
							onAdd(name, quantity);
						}}
						aria-label={t('addAria', { name: quantity ? `${quantity} ${name}` : name })}
						className="gap-2 border-border bg-background pr-3 pl-2"
					>
						<span className="flex w-[30px] shrink-0 items-center justify-center">
							<GroceryPhoto name={name} box={30} />
						</span>
						{name}
						{quantity && <span className="text-muted-foreground">{quantity}</span>}
						<PlusIcon aria-hidden className="size-4 text-muted-foreground" />
					</Button>
				</li>
			))}
		</ul>
	);
}
