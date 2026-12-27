import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';

/** Same places as InventoryList: what runs low, then the other supplies. */
export function ListSkeleton() {
	const t = useTranslations('inventory.skeleton');
	return (
		<div
			aria-busy="true"
			aria-label={t('loadingAria')}
			role="status"
			className="flex flex-col gap-6"
		>
			{[
				['w-24', 'w-20'],
				['w-24', 'w-32', 'w-20'],
			].map((names) => (
				<div key={names.length} className="flex flex-col gap-1.5">
					<div className="flex min-h-11 items-center">
						<Skeleton className="h-6 w-28 rounded-md" />
					</div>
					{names.map((name) => (
						<div key={name} className="flex min-h-15 items-center gap-3">
							<Skeleton className="size-10 shrink-0" />
							<Skeleton className={`h-4 rounded-sm ${name}`} />
							<Skeleton className="ml-auto h-11 w-35 rounded-full" />
						</div>
					))}
				</div>
			))}
		</div>
	);
}
