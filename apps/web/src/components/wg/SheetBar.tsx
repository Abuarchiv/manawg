import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { DrawerClose, DrawerTitle } from '@/components/ui/drawer';
import { ChevronLeftIcon, CloseIcon } from '@/components/ui/icons';

/**
 * Top of a sheet: round close button, centred title, optional round action on the right. With large
 * text the title takes a line of its own. A second step has `back` in place of the close button.
 */
export function SheetBar({
	title,
	action,
	back,
	named = true,
}: {
	title: ReactNode;
	action?: ReactNode;
	/** False when the sheet is named by something below the bar. */
	named?: boolean;
	back?: { label: string; onClick: () => void; disabled?: boolean };
}) {
	const t = useTranslations('shell.ui');
	const Title = named ? DrawerTitle : 'p';
	return (
		<div className="@container shrink-0 px-5 pt-2 pb-3">
			<div className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2">
				{back ? (
					<Button
						variant="secondary"
						size="icon"
						aria-label={back.label}
						disabled={back.disabled}
						onClick={back.onClick}
					>
						<ChevronLeftIcon aria-hidden />
					</Button>
				) : (
					<DrawerClose render={<Button variant="secondary" size="icon" aria-label={t('close')} />}>
						<CloseIcon aria-hidden />
					</DrawerClose>
				)}
				<Title className="text-center text-xl leading-[1.1] font-cut text-balance hyphens-auto [overflow-wrap:anywhere] @max-[16rem]:order-last @max-[16rem]:col-span-full">
					{title}
				</Title>
				<div className="col-start-3 row-start-1">{action}</div>
			</div>
		</div>
	);
}
