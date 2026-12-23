import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';

const TITLE_WIDTHS = ['w-32', 'w-40', 'w-28'];

/** Same shape as the plan: the poster of the own chore, then rows. */
export function ListSkeleton() {
	const t = useTranslations('chores.skeleton');
	return (
		<div aria-busy="true" role="status" aria-label={t('loading')} className="flex flex-col gap-2">
			<Skeleton className="h-6 w-24" />
			<Skeleton className="my-1.5 h-46 rounded-[2rem]" />
			{TITLE_WIDTHS.map((width) => (
				<div key={width} className="flex min-h-19 items-center gap-3.5">
					<Skeleton className="h-15 w-12 shrink-0 rounded-full" />
					<div className="flex flex-1 flex-col gap-2">
						<Skeleton className={`h-4 ${width}`} />
						<Skeleton className="h-3.5 w-24" />
					</div>
					<Skeleton className="mr-1 size-7 shrink-0 rounded-full" />
				</div>
			))}
		</div>
	);
}
