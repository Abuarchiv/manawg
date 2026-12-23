import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { BasketIcon } from '@/components/ui/icons';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { BundleItem } from './feed-entries';

export const PRESS =
	'outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';

/** Things side by side, to swipe through. */
export function Strip({
	bundle,
	shared,
	memberId,
}: {
	bundle: readonly BundleItem[];
	/** Several people brought it together, so each thing carries a face and a name. */
	shared: boolean;
	/** The reader. */
	memberId: string;
}) {
	const t = useTranslations('activity.feed');
	return (
		<ul className="relative -mr-5 flex gap-2 overflow-x-auto py-1 pr-5 [scrollbar-width:none]">
			{bundle.map(({ id, name, thing, href, by }) => {
				const picture = (
					<>
						<span
							aria-hidden
							className="relative flex h-[60px] w-full items-center justify-center rounded-[18px] bg-secondary"
						>
							{thing ? (
								<ThingPhoto thing={thing} box={52} style={{ maxHeight: 54 }} />
							) : (
								<BasketIcon className="size-6 opacity-60" />
							)}
							{shared && (
								<MemberAvatar
									name={by.name}
									size={22}
									className="absolute right-1 bottom-1 border-2 border-background"
								/>
							)}
						</span>
						<span className="w-full text-center text-xs leading-tight font-medium">
							<span className="line-clamp-2 [overflow-wrap:anywhere]">{name}</span>
							{shared && (
								<span className="block truncate font-normal text-muted-foreground">
									{by.id === memberId ? t('you') : by.name}
								</span>
							)}
						</span>
					</>
				);
				const tile = cn('flex flex-col items-center gap-1.5 rounded-2xl', PRESS);
				return (
					<li key={id} className="w-18 shrink-0">
						{href ? (
							<Link href={href} className={tile}>
								{picture}
							</Link>
						) : (
							<span className={tile}>{picture}</span>
						)}
					</li>
				);
			})}
		</ul>
	);
}

/** Fixed costs one below the other. The amounts are never added up: their intervals differ. */
export function CostRows({
	bundle,
	shared,
	memberId,
}: {
	bundle: readonly BundleItem[];
	shared: boolean;
	memberId: string;
}) {
	const t = useTranslations('activity.feed');
	const locale = useLocale() as Locale;
	return (
		<ul className="@container">
			{bundle.map(({ id, name, thing, href, by, amountCents, currency = 'EUR' }) => {
				const row = (
					<>
						{shared ? (
							<MemberAvatar name={by.name} size={32} />
						) : (
							<ThingTile thing={thing} size={36} />
						)}
						<span className="min-w-[min(100%,6rem)] flex-1">
							<span className="block font-semibold hyphens-auto [overflow-wrap:anywhere] [-webkit-hyphenate-limit-after:3] [-webkit-hyphenate-limit-before:4] [hyphenate-limit-chars:8_4_3]">
								{name}
							</span>
							{shared && (
								<span className="block text-meta text-muted-foreground">
									{t('by', { self: by.id === memberId ? 'yes' : 'no', name: by.name })}
								</span>
							)}
						</span>
						{amountCents !== undefined && (
							<span className="ml-auto font-semibold">
								{formatEuroCents(amountCents, currency, { locale })}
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
								'relative not-last:after:absolute not-last:after:top-[calc(50%+18px)] not-last:after:left-[15px] not-last:after:h-2 not-last:after:w-0.5 not-last:after:rounded-full not-last:after:bg-border @max-[15rem]:not-last:after:hidden',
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
