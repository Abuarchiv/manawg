import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { StageSheet } from '@/components/wg/Stage';
import { ListSkeleton } from '@/features/chores/components/ListSkeleton';

export default function Loading() {
	const t = useTranslations('common');
	return (
		<output
			aria-live="polite"
			aria-busy="true"
			aria-label={t('loading')}
			className="mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col"
		>
			<StageSheet className="gap-5">
				<Skeleton aria-hidden className="h-44 w-full rounded-[1.75rem]" />
				<ListSkeleton />
			</StageSheet>
		</output>
	);
}
