import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Fold } from '@/components/wg/Fold';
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
	photosShown,
	children,
}: {
	items: readonly ShoppingItem[];
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Only admins may remove them all. */
	onClear: (() => void) | undefined;
	clearing: boolean;
	photosShown: boolean;
	/** The rows. */
	children: ReactNode;
}) {
	const t = useTranslations('shopping.list');
	return (
		<Fold
			title={t('bought', { count: items.length })}
			aside={photosShown && <PhotoStack items={items} count={3} />}
			folds={items.length > ALWAYS_SHOWN}
			open={open}
			onOpenChange={onOpenChange}
			action={
				onClear && (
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
				)
			}
		>
			{children}
		</Fold>
	);
}
