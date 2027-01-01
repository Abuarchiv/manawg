import { useTranslations } from 'next-intl';
import { type ReactElement, type ReactNode, useEffect } from 'react';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';
import { ShoppingItemForm } from './ShoppingItemForm';
import type { ShoppingRowProps } from './ShoppingItemTile';

/** The sheet behind a row; `trigger` is the row's own button, `children` its content. */
export function ShoppingItemSheet({
	open,
	onOpenChange,
	trigger,
	children,
	...row
}: Omit<ShoppingRowProps, 'highlighted' | 'onToggle'> & {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onToggle: () => void;
	trigger: ReactElement;
	children: ReactNode;
}) {
	const t = useTranslations('shopping.row');
	const { item, onSheet } = row;
	useEffect(() => onSheet(item.id, open), [onSheet, item.id, open]);
	return (
		<Drawer
			open={open}
			showSwipeHandle={false}
			onOpenChange={(next) => {
				// A refused removal is told here, so the sheet waits for the answer.
				if (next || !row.pending) onOpenChange(next);
			}}
		>
			<DrawerTrigger
				render={trigger}
				aria-label={[t('actionsAria', { name: item.name }), item.quantity]
					.filter(Boolean)
					.join(', ')}
			>
				{children}
			</DrawerTrigger>
			<DrawerContent>
				<ShoppingItemForm {...row} onClose={() => onOpenChange(false)} />
			</DrawerContent>
		</Drawer>
	);
}
