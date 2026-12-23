import { Skeleton } from '@/components/ui/skeleton';

/** Rows in the shape of the ledger while the first answer is on its way. */
export function LedgerSkeleton() {
	return (
		<div aria-hidden className="flex flex-col">
			<Skeleton className="mb-2 h-7 w-40" />
			{['w-36', 'w-24', 'w-44', 'w-28', 'w-32'].map((width) => (
				<div key={width} className="flex min-h-18.5 items-center gap-3.5 py-2">
					<Skeleton className="size-[56px] rounded-full" />
					<div className="flex min-w-0 flex-1 flex-col gap-2">
						<Skeleton className={`h-4 ${width}`} />
						<Skeleton className="h-3.5 w-28" />
					</div>
					<Skeleton className="h-4 w-14" />
				</div>
			))}
		</div>
	);
}
