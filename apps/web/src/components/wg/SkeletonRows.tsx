import { Skeleton } from '@/components/ui/skeleton';

// Uneven like real entries; also the keys.
const ROWS = ['w-1/2', 'w-2/3', 'w-2/5', 'w-3/5', 'w-1/3', 'w-7/12'] as const;

/** Entries that are not there yet: a picture and two lines each. */
export function SkeletonRows() {
	return ROWS.map((width) => (
		<span key={width} aria-hidden className="flex items-center gap-3.5">
			<Skeleton className="size-12 shrink-0 rounded-[14px]" />
			<span className="flex min-w-0 flex-1 flex-col gap-2">
				<Skeleton className={`h-4 ${width}`} />
				<Skeleton className="h-3 w-1/4" />
			</span>
		</span>
	));
}
