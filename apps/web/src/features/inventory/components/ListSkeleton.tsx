import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { Shelf } from './Shelf';

const BOX = 104;

/** Same places as InventoryList: the shelf with two things and a half, then plain rows. */
export function ListSkeleton() {
	const t = useTranslations('inventory.skeleton');
	return (
		<div
			aria-busy="true"
			aria-label={t('loadingAria')}
			role="status"
			className="flex flex-col gap-7"
		>
			<div className="flex flex-col gap-3">
				<div className="flex min-h-11 items-center">
					<Skeleton className="h-6 w-28 rounded-md" />
				</div>
				<Shelf box={BOX}>
					{['h-22 w-14', 'h-18 w-16', 'h-24 w-12'].map((photo) => (
						<li key={photo} className="flex min-w-0 flex-col pr-1 pl-5">
							<div className="flex items-end" style={{ height: Math.round(BOX * 1.04) }}>
								<Skeleton className={`rounded-t-xl rounded-b-sm bg-foreground/10 ${photo}`} />
							</div>
							<Skeleton className="mt-7 h-4 w-20 rounded-sm" />
							<Skeleton className="mt-1.5 h-3.5 w-24 rounded-sm" />
							<Skeleton className="mt-3 mb-11 h-11 max-w-40 rounded-full" />
						</li>
					))}
				</Shelf>
			</div>
			<div className="flex flex-col">
				<Skeleton className="mb-3 h-6 w-24 rounded-md" />
				{['w-24', 'w-32', 'w-20'].map((name) => (
					<div key={name} className="flex min-h-17 items-center gap-3">
						<Skeleton className="size-13 shrink-0" />
						<div className="flex flex-1 flex-col gap-1.5">
							<Skeleton className={`h-4 rounded-sm ${name}`} />
							<Skeleton className="h-3.5 w-28 rounded-sm" />
						</div>
						<Skeleton className="h-11 w-28 rounded-full" />
					</div>
				))}
			</div>
		</div>
	);
}
