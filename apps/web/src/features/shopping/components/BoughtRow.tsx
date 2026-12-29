import { useTranslations } from 'next-intl';
import { memo, useState } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import { useDayText } from '@/core/hooks/use-day-text';
import { calendarDaysBetween } from '@/core/utils/time';
import { cn } from '@/shared/lib/cn';
import { GroceryPhoto } from './GroceryPhoto';
import { ShoppingCheck } from './ShoppingCheck';
import { ShoppingItemSheet } from './ShoppingItemSheet';
import { RowDetail, type ShoppingRowProps } from './ShoppingItemTile';

/**
 * A bought item: done, so quieter than everything still to buy. A tap opens its sheet, a tap on the
 * check puts it back on the list.
 */
export const BoughtRow = memo(function BoughtRow(row: ShoppingRowProps) {
	const { item, buyer, pending, queued, unsent, highlighted, onToggle } = row;
	const t = useTranslations('shopping.row');
	const tTime = useTranslations('common.time');
	const dayText = useDayText();
	const { identity, members } = useWg();
	const [sheetOpen, setSheetOpen] = useState(false);
	const by =
		buyer &&
		members.length > 1 &&
		t('boughtBy', {
			who: item.boughtByMemberId === identity.memberId ? 'self' : 'other',
			name: buyer.name,
		});
	const boughtAt = new Date(item.boughtAt ?? Date.now());
	const daysAgo = calendarDaysBetween(boughtAt, new Date());
	const when =
		daysAgo === 1
			? tTime('yesterday')
			: // One line for the whole date.
				daysAgo > 1 && dayText(boughtAt, 'short').replaceAll(' ', '\u00a0');
	return (
		<li
			data-shopping-row
			id={`shopping-${item.id}`}
			aria-busy={pending}
			className={cn(
				'relative -mx-5 flex min-w-0 scroll-mt-24 items-center gap-3 px-5 transition-colors duration-200',
				highlighted && 'bg-brand-soft',
			)}
		>
			<ShoppingItemSheet
				{...row}
				open={sheetOpen}
				onOpenChange={setSheetOpen}
				onToggle={() => onToggle(item)}
				trigger={
					<button
						type="button"
						tabIndex={0}
						className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl text-left text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
					/>
				}
			>
				<span className="flex w-9 shrink-0 items-center justify-center">
					<GroceryPhoto name={item.name} box={38} className="opacity-60" />
				</span>
				<span className="min-w-0 flex-1 py-1.5 [overflow-wrap:break-word]">
					<span className="mr-2 text-body font-medium line-through">{item.name}</span>
					<RowDetail pending={pending} unsent={unsent}>
						{[item.quantity, by, when].filter(Boolean).join(', ')}
					</RowDetail>
				</span>
			</ShoppingItemSheet>
			<ShoppingCheck
				item={item}
				disabled={pending || queued}
				onToggle={() => onToggle(item)}
				className="mr-0.5 size-[26px] after:-inset-y-[13px] after:-right-5 after:-left-3"
			/>
		</li>
	);
});
