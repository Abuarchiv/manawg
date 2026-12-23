import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { ITEM_GRID, ITEM_PHOTO } from './ShoppingItemTile';

const TILES = 9;

/** Same shape as the open list. */
export function ListSkeleton() {
	const t = useTranslations('shopping.skeleton');
	return (
		<div aria-busy="true" role="status" aria-label={t('loadingAria')} className={ITEM_GRID}>
			{Array.from({ length: TILES }, (_, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: places without content
				<Skeleton key={index} className={`${ITEM_PHOTO} mb-14 rounded-none`} />
			))}
		</div>
	);
}
