import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { StageSheet } from '@/components/wg/Stage';
import { ListSkeleton } from '@/features/inventory/components/ListSkeleton';
import { SuppliesStage } from '@/features/inventory/components/SuppliesStage';

export default function Loading() {
	const t = useTranslations('common');
	return (
		<output aria-live="polite" aria-busy="true" aria-label={t('loading')} className="block">
			<SuppliesStage items={[]} loading failed={false} />
			<StageSheet className="gap-4 pt-3.5">
				<Skeleton aria-hidden className="h-11 rounded-full" />
				<ListSkeleton />
			</StageSheet>
		</output>
	);
}
