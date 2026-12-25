import Link from 'next/link';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';

interface Flat {
	code: string;
	name: string;
}

const TURNS = ['rotate-6', '-rotate-12', 'rotate-20'];

/** The flats with their keys next to the name, one tap to open each. */
export function FlatList({ flats, labelledBy }: { flats: readonly Flat[]; labelledBy: string }) {
	return (
		<ul aria-labelledby={labelledBy} className="flex flex-col gap-1">
			{flats.map((flat, index) => (
				<li key={flat.code} className="@container min-w-0">
					<Link
						href={`/wg/${encodeURIComponent(flat.code)}`}
						className="relative flex min-h-20 min-w-0 items-center rounded-2xl py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
					>
						<span className="w-[70%] min-w-0 text-[1.25rem] leading-tight font-cut hyphens-manual [overflow-wrap:anywhere] @max-[19rem]:text-lg @max-[14rem]:w-full @max-[14rem]:hyphens-auto">
							{flat.name}
						</span>
						<span
							aria-hidden
							className={cn(
								'absolute top-1/2 right-0 -translate-y-1/2 @max-[14rem]:hidden',
								TURNS[index % TURNS.length],
							)}
						>
							<ThingPhoto thing="keys" box={84} className="thing-shadow" />
						</span>
					</Link>
				</li>
			))}
		</ul>
	);
}
