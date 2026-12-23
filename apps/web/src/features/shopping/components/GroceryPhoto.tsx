'use client';

import { ShoppingBasket } from 'lucide-react';
import { useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { groceryThing } from '@/shared/things';

/** Cut-out photo of a grocery; a basket when there is none for the name, or it cannot be loaded. */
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
	const [broken, setBroken] = useState<string | undefined>(undefined);
	if (thing && thing !== broken) {
		return (
			<span className="contents" onErrorCapture={() => setBroken(thing)}>
				<ThingPhoto thing={thing} box={box} {...(className ? { className } : {})} />
			</span>
		);
	}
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
