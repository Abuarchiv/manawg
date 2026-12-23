import { ShoppingBasket } from 'lucide-react';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { groceryThing } from '@/shared/things';

/** Cut-out photo of a grocery; a basket when there is none for the name. */
export function GroceryPhoto({
	name,
	box,
	className,
}: {
	name: string;
	box: number;
	className?: string;
}) {
	const thing = groceryThing(name);
	if (thing) return <ThingPhoto thing={thing} box={box} {...(className ? { className } : {})} />;
	const size = Math.round(box * 0.8);
	return (
		<span
			data-no-photo
			className={cn(
				'flex shrink-0 items-center justify-center bg-lemon text-foreground/70',
				className,
			)}
			style={{ width: size, height: size, borderRadius: Math.round(size * 0.29) }}
		>
			<ShoppingBasket style={{ width: size * 0.52, height: size * 0.52 }} strokeWidth={1.6} />
		</span>
	);
}
