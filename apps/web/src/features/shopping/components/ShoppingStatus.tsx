import { useTranslations } from 'next-intl';
import { QuietCard } from '@/components/wg/QuietCard';

/**
 * How much is still to buy. While there is something, the tab shows the number and this only says it
 * to screen readers; an empty list says so on a card.
 */
export function ShoppingStatus({
	openCount,
	boughtByMe,
	hasItems,
}: {
	openCount: number;
	/** How many of the bought items this member brought just now. */
	boughtByMe: number;
	hasItems: boolean;
}) {
	const t = useTranslations('shopping.stage');
	if (openCount > 0) {
		return (
			<p aria-live="polite" aria-atomic="true" className="sr-only">
				{t('count', { count: openCount })} {t('open', { count: openCount })}
			</p>
		);
	}
	return (
		<div aria-live="polite">
			<QuietCard
				as="p"
				thing={hasItems ? 'tote' : 'plates'}
				title={t(hasItems ? 'allBought' : 'empty')}
			>
				{boughtByMe > 0 ? t('byYou', { count: boughtByMe }) : t('next')}
			</QuietCard>
		</div>
	);
}
