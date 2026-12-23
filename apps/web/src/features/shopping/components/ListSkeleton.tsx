import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { MarketStage } from './ShoppingStage';
import { ShelfSkeleton } from './SuggestionShelf';

const NAME_WIDTHS = ['w-28', 'w-20', 'w-32', 'w-24', 'w-28', 'w-20'];

/** Height and shape of the stage, so the list below does not move once it is loaded. */
export function StageSkeleton() {
	return (
		<MarketStage>
			<div aria-hidden className="flex flex-col gap-3 self-center pb-5">
				<Skeleton className="h-14 w-16 bg-foreground/10" />
				<Skeleton className="h-5 w-28 bg-foreground/10" />
			</div>
		</MarketStage>
	);
}

/** Same shape as the suggestions and the rows of the open list. */
export function ListSkeleton() {
	const t = useTranslations('shopping.skeleton');
	return (
		<div
			aria-busy="true"
			role="status"
			aria-label={t('loadingAria')}
			className="flex flex-col gap-4"
		>
			<ShelfSkeleton />
			<div className="flex flex-col">
				{NAME_WIDTHS.map((width, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed list without identity
					<div key={index} className="flex min-h-16 items-center gap-3">
						<Skeleton className="size-[52px] shrink-0 rounded-2xl" />
						<div className="flex flex-1 flex-col gap-2">
							<Skeleton className={`h-4 ${width}`} />
							<Skeleton className="h-3 w-16" />
						</div>
						<Skeleton className="size-[28px] shrink-0 rounded-full" />
						<Skeleton className="size-[30px] shrink-0 rounded-full" />
					</div>
				))}
			</div>
		</div>
	);
}
