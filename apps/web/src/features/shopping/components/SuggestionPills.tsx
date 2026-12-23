import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@/components/ui/icons';
import { GroceryPhoto } from './GroceryPhoto';

/** One line of things to add with a tap while typing; it scrolls sideways above the input. */
export function SuggestionPills({
	names,
	onAdd,
}: {
	names: readonly string[];
	onAdd: (name: string) => void;
}) {
	const t = useTranslations('shopping.suggestions');
	return (
		<ul
			aria-label={t('staples')}
			className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-200"
		>
			{names.map((name) => (
				<li key={name} className="shrink-0">
					<Button
						type="button"
						variant="outline"
						// The keyboard stays open while several things are added in a row.
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => onAdd(name)}
						aria-label={t('addAria', { name })}
						className="min-h-11 gap-2 border-border bg-background pr-3 pl-2"
					>
						<span className="flex w-[30px] shrink-0 items-center justify-center">
							<GroceryPhoto name={name} box={30} />
						</span>
						{name}
						<PlusIcon aria-hidden className="size-4 text-muted-foreground" />
					</Button>
				</li>
			))}
		</ul>
	);
}
