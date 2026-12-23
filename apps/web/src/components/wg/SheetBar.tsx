import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { DrawerClose, DrawerTitle } from '@/components/ui/drawer';

/** Top of a sheet: round close button, centred title, optional round action on the right. */
export function SheetBar({ title, action }: { title: ReactNode; action?: ReactNode }) {
	const t = useTranslations('shell.ui');
	return (
		<div className="grid shrink-0 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2 px-4 pt-2 pb-3">
			<DrawerClose render={<Button variant="secondary" size="icon" aria-label={t('close')} />}>
				<X aria-hidden />
			</DrawerClose>
			<DrawerTitle className="text-center text-[length:min(1.125rem,7vw)] text-balance hyphens-auto [overflow-wrap:anywhere]">
				{title}
			</DrawerTitle>
			{action ?? <span />}
		</div>
	);
}
