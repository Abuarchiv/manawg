import {
	CalendarOff,
	History,
	ListChecks,
	Megaphone,
	Receipt,
	Repeat2,
	Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { activityItemKey } from '@/composition/activity';
import type { FeedActivityItem } from '@/composition/activity-types';
import { formatEuroCents } from '@/core/utils/money';
import { relativeTimeMessage } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

const kindIcon: Record<FeedActivityItem['kind'], typeof Receipt> = {
	expense: Receipt,
	shopping: ListChecks,
	announcement: Megaphone,
	chore: Sparkles,
	recurring: Repeat2,
	absence: CalendarOff,
	audit: History,
};

export function ActivityFeed({ items }: { items: FeedActivityItem[] }) {
	const t = useTranslations('activity.feed');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { identity } = useWg();
	if (items.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyTitle>{t('emptyTitle')}</EmptyTitle>
					<EmptyDescription>{t('emptyDescription')}</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	const now = Date.now();
	return (
		<ul aria-label={t('history')} className="flex flex-col">
			{items.map((item, index) => {
				const Icon = kindIcon[item.kind];
				const isMe = Boolean(item.memberId) && item.memberId === identity.memberId;
				const who = isMe ? t('you') : item.memberName;
				// Sentences („hat … geändert“) need the person in front; keywords („Brot gekauft“) are the title.
				const sentence = item.sentence === true;
				const text = isMe ? (item.selfText ?? item.text) : item.text;
				const content = (
					<>
						{item.memberId ? (
							<MemberAvatar name={isMe ? identity.name : item.memberName} size={44} />
						) : (
							<span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary">
								<Icon className="size-5" aria-hidden />
							</span>
						)}
						{/* The amount drops below the text at large font sizes so titles never break mid-word in a narrow column. */}
						<div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
							<div className="min-w-0 grow basis-[10rem]">
								<p className="line-clamp-3 text-sm break-words">
									{sentence && <span className="font-semibold">{who} </span>}
									<span className={sentence ? undefined : 'font-semibold'}>{text}</span>
								</p>
								<p className="line-clamp-2 text-meta text-muted-foreground">
									{!sentence && `${who}, `}
									<time dateTime={item.timestamp}>
										{message(relativeTimeMessage(item.timestamp, now, locale))}
									</time>
									{item.detail && `, ${item.detail}`}
								</p>
							</div>
							{item.amountCents !== undefined && (
								<span className="ml-auto shrink-0 text-sm font-semibold">
									{formatEuroCents(item.amountCents, item.currency ?? 'EUR', { locale })}
								</span>
							)}
						</div>
					</>
				);
				const row = 'flex min-h-15 items-center gap-3 rounded-xl py-2';
				return (
					<li
						key={activityItemKey(item, index)}
						className="[contain-intrinsic-size:auto_3.75rem] [content-visibility:auto]"
					>
						{item.href ? (
							<Link
								href={item.href}
								className={cn(
									row,
									'outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]',
								)}
							>
								{content}
							</Link>
						) : (
							<div className={row}>{content}</div>
						)}
					</li>
				);
			})}
		</ul>
	);
}
