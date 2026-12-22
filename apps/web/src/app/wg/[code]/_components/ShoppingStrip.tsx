import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ThingTile } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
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
			<SectionHead id="shopping-heading" href={href} action={t('all', { count: String(count) })}>
				{t('heading')}
			</SectionHead>
			<ul className="-mx-5 flex gap-3 overflow-x-auto px-5 [scrollbar-width:none]">
				{items.map((name) => (
					<li key={name} className="w-24 shrink-0">
						<Link
							href={href}
							className="flex flex-col gap-2 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-95"
						>
							<ThingTile thing={groceryThing(name)} name={name} size={96} />
							<span className="line-clamp-2 text-center text-meta font-medium break-words">
								{name}
							</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
