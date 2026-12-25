import { useLocale } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { groceryThing } from '@/shared/things';

/** Cut-out photo of a grocery; its first letter when there is none for the name. */
export function GroceryPhoto({
	name,
	box,
	className,
}: {
	name: string;
	box: number;
	className?: string;
}) {
	const locale = useLocale() as Locale;
	const thing = groceryThing(name, locale);
	if (thing) return <ThingPhoto thing={thing} box={box} {...(className ? { className } : {})} />;
	const size = Math.round(box * 0.8);
	return (
		<span
			data-no-photo
			className={cn('flex shrink-0 items-center justify-center font-bold', className)}
			aria-hidden
			style={{ width: size, height: size, fontSize: size * 0.72 }}
		>
			{[...name.trim()][0]?.toLocaleUpperCase()}
		</span>
	);
}
