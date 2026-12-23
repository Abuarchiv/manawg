import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ThingTile } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { cn } from '@/shared/lib/cn';
import { groceryThing } from '@/shared/things';

/** What is missing at home, as a shelf of photos; every tile opens the list. */
export function ShoppingStrip({
	wgBaseHref,
	count,
	items,
}: {
	wgBaseHref: string;
	count: number;
	items: string[];
}) {
	const t = useTranslations('home.shopping');
	if (count === 0) return null;
	const href = `${wgBaseHref}/shopping`;
	return (
		<section aria-labelledby="shopping-heading" className="flex min-w-0 flex-col gap-3">
			<SectionHead id="shopping-heading" href={href} action={t('all', { count })}>
				{t('heading')}
			</SectionHead>
			<ul className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
				{items.map((name) => (
					<li key={name} className="w-20 shrink-0">
						<Link
							href={href}
							className="flex flex-col items-center gap-1.5 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-95"
						>
							<ThingTile thing={groceryThing(name)} size={64} />
							<ItemName name={name} />
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}

/** "Oat milk (3 litres)" as two lines, so a narrow tile never breaks inside the brackets. */
function ItemName({ name }: { name: string }) {
	const [, item = name, amount] = name.match(/^(.+) \((.+)\)$/) ?? [];
	// A word too long for the tile is set smaller before it is broken.
	const long = item.split(/[\s-]+/).some((word) => word.length > 11);
	return (
		<span
			className={cn(
				'text-center leading-tight break-words hyphens-auto',
				long ? 'text-[0.6875rem]' : 'text-xs',
			)}
		>
			<span className="line-clamp-2 font-medium">{item}</span>{' '}
			{amount && <span className="line-clamp-1 text-muted-foreground">{amount}</span>}
		</span>
	);
}
