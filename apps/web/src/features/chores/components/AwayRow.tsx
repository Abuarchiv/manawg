'use client';

import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatShortDateRange } from '@/core/utils/time';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import type { Locale } from '@/shared/i18n/locale';

/** Who is away soon, below the plan; a tap opens the list. */
export function AwayRow({ absences }: { absences: ChoresPageState['absences'] }) {
	const t = useTranslations('chores.absence');
	const locale = useLocale() as Locale;
	const [first, ...rest] = absences.items;
	if (!first) return null;
	const range = formatShortDateRange(first.startDate, first.endDate, locale);
	const others = [...new Set(rest.map((absence) => absence.memberName))].filter(
		(name) => name !== first.memberName,
	);
	return (
		<section aria-labelledby="chores-away" className="flex min-w-0 flex-col gap-1">
			<h2 id="chores-away">{t('away')}</h2>
			<button
				type="button"
				tabIndex={0}
				aria-haspopup="dialog"
				onClick={() => absences.setOpen(true)}
				className="flex min-h-15 w-full min-w-0 flex-wrap items-center gap-3 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
			>
				<MemberAvatar name={first.memberName} size={48} />
				<span className="flex min-w-[min(8rem,100%)] flex-1 flex-col gap-1">
					<span className="text-body font-semibold [overflow-wrap:anywhere]">
						{first.memberName}
						{rest.length > 0 && t('more', { count: rest.length })}
					</span>
					<span className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
						{first.reason ? t('rangeReason', { range, reason: first.reason }) : range}
					</span>
				</span>
				<span className="flex shrink-0 -space-x-2.5">
					{others.slice(0, 3).map((name) => (
						<MemberAvatar key={name} name={name} size={32} className="ring-2 ring-background" />
					))}
				</span>
			</button>
		</section>
	);
}
