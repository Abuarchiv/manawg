'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { Stage } from '@/components/wg/Stage';
import { byUrgency, type InventoryItemDto, isBelowThreshold } from '@/features/inventory/inventory';
import { cn } from '@/shared/lib/cn';
import { groceryThing, type Thing, thingRatio } from '@/shared/things';

/** Top of the page: how much runs out, and the most urgent thing of all, larger than life. */
export function SuppliesStage({
	items,
	loading,
	failed,
}: {
	items: InventoryItemDto[];
	loading: boolean;
	/** Nothing could be loaded: the page says so below. */
	failed: boolean;
}) {
	const t = useTranslations('inventory.stage');
	const low = items.filter(isBelowThreshold).sort(byUrgency);
	const count = low.length;
	// The new number rolls in from above when less runs out, from below when more does.
	const [last, setLast] = useState({ count, step: 0 });
	if (last.count !== count) setLast({ count, step: Math.sign(count - last.count) });
	const [title, detail] = failed
		? [t('failed')]
		: items.length === 0
			? [t('none'), t('noneDetail')]
			: count > 0
				? [t('count', { count }), t('low', { count })]
				: [t('allThere'), t('allThereDetail')];
	const thing = [...low, ...items].map((item) => groceryThing(item.name)).find(Boolean) ?? 'box';
	return (
		<Stage ground="orange">
			<div className="@container">
				{/* With large text the thing moves below the words instead of standing on them. */}
				<div className="flex min-h-37 gap-x-2 @max-[14rem]:min-h-0 @max-[14rem]:flex-wrap">
					<div
						className={cn(
							'flex min-w-0 flex-col gap-1 self-center pb-5 @max-[14rem]:max-w-full @max-[14rem]:basis-full',
							!failed && 'max-w-46',
						)}
					>
						{loading ? (
							<div aria-hidden className="flex flex-col gap-2.5">
								<Skeleton className="h-9 w-40 bg-foreground/10" />
								<Skeleton className="h-5 w-28 bg-foreground/10" />
							</div>
						) : (
							<>
								<p className="overflow-hidden text-[length:min(2.5rem,11.2vw)] leading-none font-extrabold tracking-[-0.045em] @max-[14rem]:text-[length:min(2.5rem,18vw)]">
									<span
										key={title}
										className={cn(
											'inline-block motion-safe:duration-300',
											last.step > 0 && 'motion-safe:animate-in motion-safe:slide-in-from-bottom-12',
											last.step < 0 && 'motion-safe:animate-in motion-safe:slide-in-from-top-12',
										)}
									>
										{title}
									</span>
								</p>
								{detail && <p className="text-body font-medium text-pretty">{detail}</p>}
							</>
						)}
					</div>
					{!loading && !failed && <BigThing key={thing} thing={thing} />}
				</div>
			</div>
		</Stage>
	);
}

/** Runs over the edge of the screen and down behind the sheet, so only its size speaks. */
function BigThing({ thing }: { thing: Thing }) {
	const tall = thingRatio(thing) < 0.8;
	return (
		<div
			aria-hidden
			className="relative min-h-32 min-w-20 flex-1 @max-[14rem]:min-h-[136px] origin-bottom-right max-[350px]:scale-[0.78]"
		>
			<ThingPhoto
				thing={thing}
				box={tall ? 220 : 236}
				className="stage-photo absolute"
				style={
					tall
						? { top: -14, right: 0, rotate: '9deg' }
						: { bottom: -34, right: -52, rotate: '-7deg' }
				}
			/>
		</div>
	);
}
