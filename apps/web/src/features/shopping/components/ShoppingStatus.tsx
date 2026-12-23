import { useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';

/**
 * How much is still to buy. While there is something, the tab shows the number and this only says it
 * to screen readers; an empty list says so in the middle of the page.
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
		<div aria-live="polite" className="flex flex-col items-center gap-1 pt-3 pb-2 text-center">
			<ThingPhoto thing={hasItems ? 'tote' : 'plates'} box={168} className="stage-photo" />
			<p className="mt-4 text-2xl font-cut text-balance">{t(hasItems ? 'allBought' : 'empty')}</p>
			<p className="text-body text-muted-foreground">
				{boughtByMe > 0 ? t('byYou', { count: boughtByMe }) : t('next')}
			</p>
		</div>
	);
}
