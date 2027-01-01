import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { todayInputValue } from '@/core/utils/local-date';
import { formatShortDate } from '@/core/utils/time';
import { type AbsenceInput, absencesOn } from '@/features/chores/absence';
import { CALENDAR_ROW } from '@/features/events/components/CalendarEntryRow';
import type { Locale } from '@/shared/i18n/locale';

/** Who is away on the chosen day; a tap opens the absences. The API knows no past ones. */
export function AwayOnDay({ day }: { day: Date }) {
	const t = useTranslations('events');
	const locale = useLocale() as Locale;
	const { wg, identity } = useWg();
	const code = encodeURIComponent(wg.shareCode);
	const { data } = useCachedFetch<{ absences: AbsenceInput[] }>(`/api/wg/${code}/absences`, {
		memberId: identity.memberId,
	});
	const away = absencesOn(data?.absences ?? [], todayInputValue(day), wg.timeZone);
	if (away.length === 0) return null;
	return (
		<ul className="flex min-w-0 flex-col">
			{away.map(({ id, memberId, memberName, endDate }) => (
				<li key={id}>
					<Link
						href={`/wg/${code}/chores?panel=absences&absence=${encodeURIComponent(id)}`}
						className={CALENDAR_ROW}
					>
						<MemberAvatar name={memberName} size={40} />
						<span className="flex min-w-0 flex-1 flex-col gap-0.5">
							<span className="text-body font-semibold break-words">
								{t('agenda.away', {
									self: memberId === identity.memberId ? 'yes' : 'no',
									name: memberName,
								})}
							</span>
							<span className="text-meta text-muted-foreground">
								{t('time.until', { when: formatShortDate(endDate, wg.timeZone, locale) })}
							</span>
						</span>
					</Link>
				</li>
			))}
		</ul>
	);
}
