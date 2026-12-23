import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';

/** The fields of the posts before the first answer. */
export function AnnouncementSkeleton() {
	const t = useTranslations('pinboard.page');
	return (
		<output
			className="flex flex-col gap-6 px-5 pt-3"
			aria-label={t('loadingAria')}
			aria-busy="true"
		>
			{['first', 'second', 'third'].map((key) => (
				<span key={key} className="flex gap-3">
					<Skeleton className="size-10 shrink-0 rounded-full" />
					<span className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
						<Skeleton className="h-4 w-28 max-w-full" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-2/3" />
					</span>
				</span>
			))}
		</output>
	);
}
