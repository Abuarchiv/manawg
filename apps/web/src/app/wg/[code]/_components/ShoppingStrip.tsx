import { useTranslations } from 'next-intl';
import { SectionHead } from '@/components/wg/SectionHead';
import { CARD_ROW, ThingCard } from '@/components/wg/ThingCard';
import { GroceryPhoto } from '@/features/shopping/components/GroceryPhoto';

/** What is missing at home, as photos with the face of whoever put it on the list; every card opens the list. */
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
			<ul className={CARD_ROW}>
				{items.map((name, index) => {
					// "Oat milk (3 litres)" as title and quiet line.
					const [, item = name, amount] = name.match(/^(.+) \((.+)\)$/) ?? [];
					return (
						<ThingCard
							key={name}
							href={href}
							picture={<GroceryPhoto name={name} box={80} />}
							person={addedBy[index]}
							title={item}
						>
							{amount}
						</ThingCard>
					);
				})}
			</ul>
		</section>
	);
}
