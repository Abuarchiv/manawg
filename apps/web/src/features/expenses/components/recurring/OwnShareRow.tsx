'use client';

import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { dateTimeFormat } from '@/shared/i18n/intl';

interface OwnShareRowProps {
	monthly: ReadonlyMap<string, { mineCents: number }>;
	memberName: string;
	/** The entry whose photo stands on the stage above. */
	next: RecurringExpense;
	onOpen: (recurringExpense: RecurringExpense) => void;
}

/** What of the monthly sum is the member's own, and what is booked next. */
export function OwnShareRow({ monthly, memberName, next, onOpen }: OwnShareRowProps) {
	const t = useTranslations('expenses-recurring.page');
	const locale = useLocale();
	const day = dateTimeFormat(locale, {
		day: 'numeric',
		month: 'long',
		timeZone: 'Europe/Berlin',
	}).format(new Date(next.nextDueAt));
	return (
		<div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-dashed border-foreground/25 pb-4 dark:border-foreground/30">
			<MemberAvatar name={memberName} size={44} />
			<p className="flex min-w-min flex-1 flex-col gap-0.5">
				<span className="text-sm whitespace-nowrap">{t('ownShare')}</span>
				{[...monthly].map(([currency, { mineCents }]) => (
					<span key={currency} className="text-lg font-bold whitespace-nowrap">
						{formatEuroCents(Math.round(mineCents), currency, { locale })}
					</span>
				))}
			</p>
			<button
				type="button"
				onClick={() => onOpen(next)}
				className="-my-1 ml-auto flex max-w-[max(50%,8rem)] flex-col gap-0.5 rounded-lg py-1 text-right outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
			>
				<span className="line-clamp-2 text-sm [overflow-wrap:anywhere]">
					{t('next', { name: next.description })}
				</span>{' '}
				<span className="text-lg font-bold">{day}</span>
			</button>
		</div>
	);
}
