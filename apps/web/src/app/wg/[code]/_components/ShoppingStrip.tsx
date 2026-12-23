import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { memberGround, NOBODY_GROUND } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { GroceryPhoto } from '@/features/shopping/components/GroceryPhoto';
import { cn } from '@/shared/lib/cn';

/** What is missing at home, as photos on the colour of whoever put it on the list; every tile opens the list. */
export function ShoppingStrip({
	wgBaseHref,
	count,
	items,
	addedBy,
}: {
	wgBaseHref: string;
	count: number;
	items: string[];
	/** Name of the member behind each of the items. */
	addedBy: string[];
}) {
	const t = useTranslations('home.shopping');
	if (count === 0) return null;
	const href = `${wgBaseHref}/shopping`;
	return (
		<section aria-labelledby="shopping-heading" className="flex min-w-0 flex-col gap-3">
			<SectionHead id="shopping-heading" href={href} action={t('all', { count })}>
				{t('heading')}
			</SectionHead>
			<ul className="-mx-5 flex gap-0.5 overflow-x-auto px-5 [scrollbar-width:none]">
				{items.map((name, index) => (
					<li
						key={name}
						className="w-28 shrink-0 first:*:rounded-l-[1.75rem] last:*:rounded-r-[1.75rem]"
					>
						<Link
							href={href}
							style={addedBy[index] ? memberGround(addedBy[index]) : NOBODY_GROUND}
							className="studio flex h-36 flex-col items-center justify-between overflow-hidden px-2 pt-3 pb-2.5 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset active:opacity-70"
						>
							<GroceryPhoto name={name} box={78} />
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
				'px-0.5 leading-tight break-words hyphens-auto',
				long ? 'text-[0.6875rem]' : 'text-xs',
			)}
		>
			<span className="line-clamp-2 font-medium">{item}</span>{' '}
			{amount && <span className="line-clamp-1">{amount}</span>}
		</span>
	);
}
