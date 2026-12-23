import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { Stage, StageSheet } from '@/components/wg/Stage';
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
			<Stage ground="green" className="pt-3 pb-3">
				<Skeleton aria-hidden className="h-42.5 w-full rounded-[1.25rem] bg-foreground/10" />
			</Stage>
			<StageSheet className="gap-5">
				<ListSkeleton />
			</StageSheet>
		</output>
	);
}
