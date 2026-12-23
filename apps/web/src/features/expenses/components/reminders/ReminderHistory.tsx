import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import { formatTimeFull, relativeTimeMessage } from '@/core/utils/time';
import type { ReminderHistoryItem } from '@/features/expenses/expense-types';
import { useMessage } from '@/shared/i18n/message';

interface ReminderHistoryProps {
	items: ReadonlyArray<ReminderHistoryItem>;
	memberName: (id: string) => string;
	currentMemberId: string;
}

// The API stores internal channel codes.
const CHANNELS = ['push', 'inapp'] as const;

function channelKey(channel: string): (typeof CHANNELS)[number] | 'unknown' {
	return CHANNELS.find((known) => known === channel) ?? 'unknown';
}

/** Reminders of the last weeks: who got one, for whose money, when, how and about how much. */
export function ReminderHistory({ items, memberName, currentMemberId }: ReminderHistoryProps) {
	const locale = useLocale();
	const t = useTranslations('expenses-debts.history');
	const message = useMessage();
	return (
		<ul className="flex flex-col">
			{items.map((item) => (
				<li key={item.id} className="flex min-h-16 min-w-0 items-center gap-3.5 py-1.5">
					<MemberAvatar name={memberName(item.debtorMemberId)} size={44} />
					<span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
						<span className="flex min-w-[min(100%,7rem)] flex-1 flex-col">
							<span className="text-body font-semibold [overflow-wrap:anywhere]">
								{t('line', {
									debtorSelf: item.debtorMemberId === currentMemberId ? 'yes' : 'no',
									debtor: memberName(item.debtorMemberId),
									creditorSelf: item.creditorMemberId === currentMemberId ? 'yes' : 'no',
									creditor: memberName(item.creditorMemberId),
								})}
							</span>
							<span className="text-meta text-muted-foreground">
								<time dateTime={item.sentAt} title={formatTimeFull(item.sentAt, locale)}>
									{message(relativeTimeMessage(item.sentAt, Date.now(), locale))}
								</time>
								{`, ${t(`channel.${channelKey(item.channel)}`)}`}
							</span>
						</span>
						<span className="ml-auto text-body font-semibold whitespace-nowrap">
							{formatEuroCents(item.amountCents, item.currency, { locale })}
						</span>
					</span>
				</li>
			))}
		</ul>
	);
}
