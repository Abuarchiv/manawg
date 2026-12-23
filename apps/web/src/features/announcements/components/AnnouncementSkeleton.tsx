import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';

/** The fields of the posts before the first answer. */
export function AnnouncementSkeleton() {
	const t = useTranslations('pinboard.page');
	return (
		<output className="flex flex-col gap-0.5" aria-label={t('loadingAria')} aria-busy="true">
			{['first', 'second', 'third'].map((key) => (
				<Skeleton
					key={key}
					className="h-44 rounded-none first:rounded-t-[1.75rem] last:rounded-b-[1.75rem]"
				/>
			))}
		</output>
	);
}
