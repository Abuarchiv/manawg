import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { GroceryPhoto } from '@/features/shopping/components/GroceryPhoto';

const PHOTOS = 3;
/** "Oat milk (3 litres)" without its amount. */
const plain = (name: string) => name.replace(/ \(.+\)$/, '');

/** What is missing at home in one line: the words, and the first things standing together beside them. */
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
	const names = items.map(plain);
	return (
		<section aria-labelledby="shopping-heading" className="@container min-w-0">
			<Link
				href={`${wgBaseHref}/shopping`}
				className="flex min-w-0 items-center gap-4 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
			>
				<span className="flex min-w-0 flex-1 flex-col gap-0.5">
					<h2 id="shopping-heading" className="hyphens-auto [overflow-wrap:anywhere]">
						{t('heading')}
					</h2>
					<span className="line-clamp-2 text-meta text-muted-foreground">
						{t('names', { names: names.slice(0, PHOTOS).join(', '), more: count - PHOTOS })}
					</span>
				</span>
				<span aria-hidden className="flex shrink-0 items-end pr-1 @max-[14rem]:hidden">
					{names.slice(0, PHOTOS).map((name) => (
						<span key={name} className="-mr-2 flex">
							<GroceryPhoto name={name} box={64} />
						</span>
					))}
				</span>
			</Link>
		</section>
	);
}
