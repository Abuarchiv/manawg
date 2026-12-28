import { Checkbox } from '@base-ui/react/checkbox';
import { useTranslations } from 'next-intl';
import { CheckIcon } from '@/components/ui/icons';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { cn } from '@/shared/lib/cn';

/** Round check of an item: turns green at once, without the drawn-in tick of the shared checkbox. */
export function ShoppingCheck({
	item,
	disabled,
	onToggle,
	className,
}: {
	item: ShoppingItem;
	disabled: boolean;
	onToggle: () => void;
	/** Size, and the reach of the invisible tap area. */
	className: string;
}) {
	const t = useTranslations('shopping.row');
	const bought = item.boughtAt !== null;
	return (
		<Checkbox.Root
			nativeButton
			render={<button type="button" />}
			data-slot="checkbox"
			checked={bought}
			onCheckedChange={onToggle}
			disabled={disabled}
			aria-label={t(bought ? 'checkReopenAria' : 'checkCompleteAria', { name: item.name })}
			className={cn(
				"group/check relative flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-input bg-background text-on-brand outline-none transition-[background-color,border-color,scale] duration-100 after:absolute after:content-[''] focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 data-checked:border-brand data-checked:bg-brand motion-safe:active:scale-90",
				className,
			)}
		>
			<CheckIcon
				data-slot="checkbox-indicator"
				aria-hidden
				strokeWidth={3.2}
				className="size-[60%] scale-0 transition-transform duration-200 ease-[cubic-bezier(0.3,1.7,0.5,1)] group-data-checked/check:scale-100"
			/>
		</Checkbox.Root>
	);
}
