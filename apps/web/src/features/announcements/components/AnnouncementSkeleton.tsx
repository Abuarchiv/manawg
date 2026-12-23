import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';

/** Posts in outline: avatar on the left, name, text and actions beside it. */
export function AnnouncementSkeleton() {
	const t = useTranslations('pinboard.page');
	return (
		<output className="-mx-4 flex flex-col" aria-label={t('loadingAria')} aria-busy="true">
			{['first', 'second', 'third', 'fourth'].map((key) => (
				<div key={key} className="flex min-w-0 gap-2.5 border-t border-border px-4 pt-4 pb-5">
					<Skeleton className="size-10.5 shrink-0 rounded-full" />
					<div className="flex min-w-0 flex-1 flex-col gap-2.5 pt-1">
						<Skeleton className="h-4 w-1/3 rounded-full" />
						<Skeleton className="mt-1 h-4 w-full rounded-full" />
						<Skeleton className="h-4 w-3/4 rounded-full" />
						<Skeleton className="mt-2 h-5 w-1/2 rounded-full" />
					</div>
				</div>
			))}
		</output>
	);
}
