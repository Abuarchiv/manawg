import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { DrawerClose, DrawerTitle } from '@/components/ui/drawer';

/**
 * Top of a sheet: round close button, centred title, optional round action on the right. With large
 * text the title takes a line of its own.
 */
export function SheetBar({ title, action }: { title: ReactNode; action?: ReactNode }) {
	const t = useTranslations('shell.ui');
	return (
		<div className="@container shrink-0 px-4 pt-2 pb-3">
			<div className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2">
				<DrawerClose render={<Button variant="secondary" size="icon" aria-label={t('close')} />}>
					<X aria-hidden />
				</DrawerClose>
				<DrawerTitle className="text-center text-lg text-balance hyphens-auto [overflow-wrap:anywhere] @max-[16rem]:order-last @max-[16rem]:col-span-full">
					{title}
				</DrawerTitle>
				<div className="col-start-3 row-start-1">{action}</div>
			</div>
		</div>
	);
}
