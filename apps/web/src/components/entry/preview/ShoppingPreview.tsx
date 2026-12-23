import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PlusIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { TickRow } from './parts';

/** What was bought before, each on its own colour. */
const AGAIN = [
	['bread', 'bg-rose'],
	['butter', 'bg-lemon'],
	['tomatoes', 'bg-leaf'],
	['coffee', 'bg-sky'],
] as const;
type Article = (typeof AGAIN)[number][0];

const LIST = [
	['oatmilk', 'Mika'],
	['bananas', 'Lea'],
	['dishsoap', 'Emma'],
] as const;

/** A tap on something bought before puts it on the list. */
export function ShoppingPreview() {
	const t = useTranslations('entry.preview.shopping');
	const [added, setAdded] = useState<readonly Article[]>([]);
	// The last article is already in the trolley.
	const [ticked, setTicked] = useState<readonly string[]>(['dishsoap']);
	const toggle = (id: string) =>
		setTicked((now) => (now.includes(id) ? now.filter((other) => other !== id) : [...now, id]));
	const left = AGAIN.filter(([id]) => !added.includes(id));
	return (
		<>
			{left.length > 0 && (
				<div className="@container flex flex-col gap-2.5">
					<h3 className="text-base font-bold">{t('again')}</h3>
					<ul className="grid grid-cols-4 gap-2.5 @max-[15rem]:grid-cols-2">
						{left.map(([id, ground]) => (
							<li key={id} className="min-w-0">
								<button
									type="button"
									onClick={() => setAdded((now) => [id, ...now])}
									aria-label={t('add', { name: t(id) })}
									className="group/tile flex w-full min-w-0 flex-col gap-1.5 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.94]"
								>
									<span
										className={cn(
											'relative flex aspect-square w-full items-center justify-center rounded-2xl',
											ground,
										)}
									>
										<ThingPhoto thing={id} box={72} style={{ width: '84%', height: '84%' }} />
										<span className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-foreground text-background ring-3 ring-background">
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
			<ul className="-mx-5 flex flex-col">
				{added.map((id) => (
					<TickRow
						key={id}
						thing={id}
						title={t(id)}
						detail={t('byYou')}
						checked={ticked.includes(id)}
						onToggle={() => toggle(id)}
					/>
				))}
				{LIST.map(([id, person]) => (
					<TickRow
						key={id}
						thing={id}
						person={person}
						title={t(id)}
						detail={t(`${id}By`)}
						checked={ticked.includes(id)}
						onToggle={() => toggle(id)}
					/>
				))}
			</ul>
		</>
	);
}
