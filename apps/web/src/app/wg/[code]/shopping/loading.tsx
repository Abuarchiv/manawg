import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { StageSheet } from '@/components/wg/Stage';
import { ListSkeleton, StageSkeleton } from '@/features/shopping/components/ListSkeleton';

export default function Loading() {
	const t = useTranslations('common');
	return (
		<output
			aria-live="polite"
			aria-busy="true"
			aria-label={t('loading')}
			className="mx-auto flex w-full max-w-4xl flex-col"
		>
			<StageSkeleton />
			<StageSheet className="gap-4 pt-3.5">
				<Skeleton aria-hidden className="h-11 w-full rounded-full" />
				<ListSkeleton />
			</StageSheet>
		</output>
	);
}
