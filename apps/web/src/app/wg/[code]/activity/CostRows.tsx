import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { PersonThing } from '@/components/wg/PersonThing';
import { formatMoney } from '@/core/utils/money';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { BundleItem } from './feed-entries';

export const PRESS =
	'outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';

/** Fixed costs one below the other. The amounts are never added up: their intervals differ. */
export function CostRows({
	bundle,
	shared,
	charged = false,
	memberId,
}: {
	bundle: readonly BundleItem[];
	shared: boolean;
	/** Booked by the app: the name is who pays, not who entered it. */
	charged?: boolean;
	memberId: string;
}) {
	const t = useTranslations('activity.feed');
	const locale = useLocale() as Locale;
	return (
		<ul className="@container">
			{bundle.map(({ id, name, thing, href, by, amountCents, currency = DEFAULT_CURRENCY }) => {
				const row = (
					<>
						<PersonThing things={[thing ?? 'receipt']} name={by.name} size={40} />
						<span className="min-w-[min(100%,6rem)] flex-1">
							<span className="block font-semibold hyphens-auto [overflow-wrap:anywhere] [hyphenate-limit-chars:8_4_3]">
								{name}
							</span>
							{shared && (
								<span className="block text-meta text-muted-foreground">
									{t(charged ? 'paidBy' : 'by', {
										self: by.id === memberId ? 'yes' : 'no',
										name: by.name,
									})}
								</span>
							)}
						</span>
						{amountCents !== undefined && (
							<span className="ml-auto font-semibold">
								{formatMoney(amountCents, currency, { locale })}
							</span>
						)}
					</>
				);
				const layout = 'flex min-h-11 flex-wrap items-center gap-x-3 rounded-xl py-1 text-body';
				return (
					<li
						key={id}
						className={cn(
							shared &&
								'relative not-last:after:absolute not-last:after:top-[calc(50%+21px)] not-last:after:left-[19px] not-last:after:h-2 not-last:after:w-0.5 not-last:after:rounded-full not-last:after:bg-border @max-[15rem]:not-last:after:hidden',
						)}
					>
						{href ? (
							<Link href={href} className={cn(layout, PRESS)}>
								{row}
							</Link>
						) : (
							<span className={layout}>{row}</span>
						)}
					</li>
				);
			})}
		</ul>
	);
}
