import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PlusIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { TickBox } from './parts';

/** What was bought before. */
const AGAIN = ['bread', 'butter', 'tomatoes', 'coffee'] as const;
type Article = (typeof AGAIN)[number];
const isArticle = (id: string): id is Article => AGAIN.some((other) => other === id);

const LIST = ['oatmilk', 'bananas', 'dishsoap'] as const;

/** A tap on something bought before puts it on the list. */
export function ShoppingPreview() {
	const t = useTranslations('entry.preview.shopping');
	const [added, setAdded] = useState<readonly Article[]>([]);
	// The last article is already in the trolley.
	const [ticked, setTicked] = useState<readonly string[]>(['dishsoap']);
	const toggle = (id: string) =>
		setTicked((now) => (now.includes(id) ? now.filter((other) => other !== id) : [...now, id]));
	const left = AGAIN.filter((id) => !added.includes(id));
	return (
		<>
			{left.length > 0 && (
				<div className="@container flex flex-col gap-2.5">
					<h3 className="text-[1.4375rem] leading-none font-cut">{t('again')}</h3>
					<ul className="grid grid-cols-4 gap-0.5 @max-[15rem]:grid-cols-2">
						{left.map((id) => (
							<li key={id} className="min-w-0">
								<button
									type="button"
									onClick={() => setAdded((now) => [id, ...now])}
									aria-label={t('add', { name: t(id) })}
									className="group/tile flex w-full min-w-0 flex-col gap-1.5 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.94]"
								>
									<span className="relative flex aspect-square w-full items-center justify-center bg-secondary">
										<ThingPhoto thing={id} box={72} style={{ width: '84%', height: '84%' }} />
										<span className="absolute right-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-full bg-foreground text-background">
											<PlusIcon aria-hidden className="size-4" strokeWidth={2.6} />
										</span>
									</span>
									<span className="truncate text-meta font-medium">{t(id)}</span>
								</button>
							</li>
						))}
					</ul>
				</div>
			)}
			<ul className="-mx-5 grid grid-cols-[repeat(auto-fill,minmax(max(6rem,calc((100%-4px)/3)),1fr))] gap-0.5">
				{[...added, ...LIST].map((id) => {
					const checked = ticked.includes(id);
					return (
						<li key={id} className="motion-safe:animate-in motion-safe:fade-in">
							<label
								htmlFor={`preview-${id}`}
								className={cn(
									'relative flex h-full cursor-pointer flex-col px-3 pt-4 pb-3 text-meta leading-tight transition-colors duration-150',
									checked ? 'bg-yellow text-on-yellow' : 'bg-secondary',
								)}
							>
								<span
									aria-hidden
									className={cn(
										'mb-3 flex h-22 items-center justify-center',
										checked && 'opacity-25',
									)}
								>
									<ThingPhoto thing={id} box={84} />
								</span>
								<TickBox
									id={`preview-${id}`}
									title={t(id)}
									checked={checked}
									onToggle={() => toggle(id)}
									className="absolute top-2.5 right-2.5 [&>input]:checked:border-on-yellow [&>input]:checked:bg-on-yellow [&>svg]:text-yellow"
								/>
								<span className={cn('font-semibold hyphens-auto', checked && 'line-through')}>
									{t(id)}
								</span>
								<span className={cn('text-xs', !checked && 'text-muted-foreground')}>
									{isArticle(id) ? t('byYou') : t(`${id}By`)}
								</span>
							</label>
						</li>
					);
				})}
			</ul>
		</>
	);
}
