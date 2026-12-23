import { GroceryPhoto } from './GroceryPhoto';
import type { ShoppingItem } from './shopping-types';

/** The first of these items as overlapping photos. */
export function PhotoStack({ items, count }: { items: readonly ShoppingItem[]; count: number }) {
	return (
		<span aria-hidden className="flex shrink-0 items-center pl-4">
			{items.slice(0, count).map((item) => (
				<span key={item.id} className="-ml-4 flex w-9 items-center justify-center">
					<GroceryPhoto name={item.name} box={38} />
				</span>
			))}
		</span>
	);
}
