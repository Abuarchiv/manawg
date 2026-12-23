import { CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { type Thing, thingRatio, thingTone } from '@/shared/things';

/** What an entry of the flat is about, at its right edge: one thing, or two of several. */
export function FeedTile({
	things,
	ground,
	done = false,
	className,
}: {
	things: readonly Thing[];
	/** Colour of the area; without one the tone of the thing. */
	ground?: string | null;
	done?: boolean;
	className?: string;
}) {
	const [first] = things;
	if (!first) return null;
	const pair = things.length > 1;
	return (
		<span aria-hidden className={cn('relative shrink-0 self-start', className)}>
			<span
				className={cn(
					'flex size-[56px] items-center justify-center overflow-hidden rounded-[16px]',
					ground,
				)}
				style={ground ? undefined : { background: thingTone(first) }}
			>
				{things.map((thing, index) => (
					<ThingPhoto
						key={thing}
						thing={thing}
						box={pair ? 42 : 62}
						className={cn(
							'thing-shadow',
							pair ? (index ? 'mt-3 -ml-3 rotate-8' : '-mt-3 -rotate-8') : 'rotate-6',
						)}
						// Wide things run over their ground, narrow ones stand on it whole.
						{...(!pair && thingRatio(thing) <= 1.15 && { style: { width: 48, height: 48 } })}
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
