import Link from 'next/link';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';

interface Flat {
	code: string;
	name: string;
}

/** Neighbours in the list never share a colour. */
const GROUNDS = ['bg-lilac', 'bg-leaf', 'bg-sky', 'bg-rose', 'bg-sand', 'bg-mint'];
const TURNS = ['rotate-6', '-rotate-12', 'rotate-20'];

/** Flats as door plates with the keys next to the name, one tap to open each. */
export function FlatList({ flats, labelledBy }: { flats: readonly Flat[]; labelledBy: string }) {
	return (
		<ul aria-labelledby={labelledBy} className="flex flex-col gap-2.5">
			{flats.map((flat, index) => (
				<li key={flat.code} className="@container min-w-0">
					<Link
						href={`/wg/${encodeURIComponent(flat.code)}`}
						className={cn(
							'relative flex min-h-26 min-w-0 items-center overflow-hidden rounded-2xl px-5 py-4 outline-none @max-[14rem]:px-3 focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]',
							GROUNDS[index % GROUNDS.length],
						)}
					>
						<span className="w-[70%] min-w-0 text-[1.25rem] leading-tight font-extrabold tracking-[-0.03em] hyphens-manual [overflow-wrap:anywhere] @max-[19rem]:text-lg @max-[14rem]:w-full @max-[14rem]:hyphens-auto">
							{flat.name}
						</span>
						<span
							aria-hidden
							className={cn(
								'absolute top-1/2 -right-9 -translate-y-1/2 @max-[19rem]:-right-14 @max-[14rem]:hidden',
								TURNS[index % TURNS.length],
							)}
						>
							<ThingPhoto thing="keys" box={130} className="thing-shadow" />
						</span>
					</Link>
				</li>
			))}
		</ul>
	);
}
