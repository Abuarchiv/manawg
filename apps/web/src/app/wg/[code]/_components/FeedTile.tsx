import { CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/** What an entry of the flat is about, at its right edge: one thing, or two of several. */
export function FeedTile({
	things,
	done = false,
	className,
}: {
	things: readonly Thing[];
	done?: boolean;
	className?: string;
}) {
	const [first] = things;
	if (!first) return null;
	const pair = things.length > 1;
	return (
		<span aria-hidden className={cn('relative shrink-0 self-start', className)}>
			<span className="flex size-[52px] items-center justify-center overflow-hidden rounded-[15px] bg-secondary">
				{things.map((thing, index) => (
					<ThingPhoto
						key={thing}
						thing={thing}
						box={pair ? 34 : 42}
						className={cn(pair && (index ? 'mt-2.5 -ml-3' : '-mt-2.5'))}
					/>
				))}
			</span>
			{done && (
				<span className="absolute -bottom-1 -left-1.5 flex size-5.5 items-center justify-center rounded-full border-2 border-background bg-foreground text-background">
					<CheckIcon className="size-2.5" strokeWidth={3.5} />
				</span>
			)}
		</span>
	);
}
