import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDownIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/shared/lib/cn';
import { PhotoStack } from './PhotoStack';
import type { ShoppingItem } from './shopping-types';

/** So few bought items are shown right away. */
const ALWAYS_SHOWN = 3;

/** What is already bought: one row with a few photos, a tap shows the items. */
export function BoughtSection({
	items,
	open,
	onOpenChange,
	onClear,
	clearing,
	children,
}: {
	items: readonly ShoppingItem[];
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Only admins may remove them all. */
	onClear: (() => void) | undefined;
	clearing: boolean;
	/** The rows. */
	children: ReactNode;
}) {
	const t = useTranslations('shopping.list');
	const listId = useId();
	const folds = items.length > ALWAYS_SHOWN;
	const shown = open || !folds;
	const title = t('bought', { count: items.length });
	return (
		<div className="flex flex-col gap-1">
			<div className="flex min-h-11 items-center justify-between gap-x-3">
				{folds ? (
					<h2 className="min-w-0 flex-1">
						<button
							type="button"
							tabIndex={0}
							aria-expanded={open}
							aria-controls={listId}
							onClick={() => onOpenChange(!open)}
							className="flex min-h-13 w-full items-center gap-2 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							{title}
							<ChevronDownIcon
								aria-hidden
								className={cn(
									'size-5 text-muted-foreground motion-safe:transition-transform motion-safe:duration-200',
									open && 'rotate-180',
								)}
							/>
							{!open && (
								<span className="ml-auto opacity-80">
									<PhotoStack items={items} count={3} />
								</span>
							)}
						</button>
					</h2>
				) : (
					<h2>{title}</h2>
				)}
				{shown && onClear && (
					<Button
						variant="ghost"
						onClick={onClear}
						disabled={clearing}
						aria-label={t('clearBoughtAria', { count: items.length })}
						className="-mr-3 px-3 text-muted-foreground"
					>
						{clearing && <Spinner aria-hidden />}
						{t('clearBought')}
					</Button>
				)}
			</div>
			<div
				id={listId}
				className={cn(
					folds &&
						'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-200',
				)}
			>
				{shown && children}
			</div>
		</div>
	);
}
