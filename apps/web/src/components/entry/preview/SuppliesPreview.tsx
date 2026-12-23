import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon, MinusIcon, PlusIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import styles from '../entry.module.css';

const SUPPLIES = [
	['toiletpaper', 2, 92],
	['coffee', 1, 104],
] as const;
type Supply = (typeof SUPPLIES)[number][0];
/** From this number on something is running low. */
const LOW = 1;
/** As many as fit next to each other on the board. */
const VISIBLE = 4;

const STEP =
	'flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-90 motion-safe:transition-transform aria-disabled:opacity-40';

/** Things on a shelf: take some away and the list offers itself. */
export function SuppliesPreview() {
	const t = useTranslations('entry.preview.supplies');
	const [stock, setStock] = useState<Record<Supply, number>>({ toiletpaper: 2, coffee: 1 });
	const [listed, setListed] = useState<readonly Supply[]>([]);
	return (
		<ul className={cn('@container -mx-5 grid grid-cols-2 px-2.5', styles.shelf)}>
			{SUPPLIES.map(([id, , box]) => {
				const count = stock[id];
				const onList = listed.includes(id);
				const step = (by: number) =>
					setStock((now) => ({ ...now, [id]: Math.max(0, now[id] + by) }));
				return (
					<li key={id} className="flex min-w-0 flex-col gap-1 px-2.5 pb-4">
						<span aria-hidden className="flex h-36 items-end">
							{Array.from({ length: Math.min(count, VISIBLE) }, (_, place) => (
								<span
									// biome-ignore lint/suspicious/noArrayIndexKey: the place on the shelf is the identity.
									key={place}
									className={cn(
										'flex min-w-0 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-5 motion-safe:duration-300',
										place === Math.min(count, VISIBLE) - 1 ? 'shrink-0' : 'shrink',
									)}
								>
									<ThingPhoto thing={id} box={box} />
								</span>
							))}
						</span>
						<h3 className="mt-6 text-base font-bold break-words hyphens-auto @max-[14rem]:text-meta">
							{t(id)}
						</h3>
						<p aria-live="polite" className="text-meta text-muted-foreground">
							{count === 0 ? t('empty') : count <= LOW ? t('low') : t('threshold', { count: LOW })}
						</p>
						<div className="mt-1.5 flex max-w-40 items-center justify-between rounded-full bg-secondary">
							<button
								type="button"
								aria-disabled={count === 0}
								aria-label={t('less', { name: t(id) })}
								onClick={() => step(-1)}
								className={STEP}
							>
								<MinusIcon aria-hidden className="size-4.5" />
							</button>
							<span aria-live="polite" className="text-lg font-bold">
								{count}
							</span>
							<button
								type="button"
								aria-label={t('more', { name: t(id) })}
								onClick={() => step(1)}
								className={STEP}
							>
								<PlusIcon aria-hidden className="size-4.5" />
							</button>
						</div>
						{count <= LOW && (
							<Button
								type="button"
								variant="ghost"
								aria-pressed={onList}
								onClick={() =>
									setListed((now) => (onList ? now.filter((other) => other !== id) : [...now, id]))
								}
								className="-ml-2 self-start px-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
							>
								<span
									aria-hidden
									className={cn(
										'flex size-6 items-center justify-center rounded-full',
										onList ? 'bg-yellow text-on-yellow' : 'bg-secondary',
									)}
								>
									{onList ? (
										<CheckIcon className="size-3.5!" />
									) : (
										<PlusIcon className="size-3.5!" />
									)}
								</span>
								{t(onList ? 'onList' : 'toList')}
							</Button>
						)}
					</li>
				);
			})}
		</ul>
	);
}
