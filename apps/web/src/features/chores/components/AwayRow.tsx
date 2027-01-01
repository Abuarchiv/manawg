'use client';

import { useLocale, useTranslations } from 'next-intl';
import { OpenRow } from '@/components/wg/Fold';
import { useWg } from '@/components/wg/WgContextProvider';
import { toDayKey } from '@/core/utils/flat-day';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** Who is away soon, below the plan; a tap opens the list and the form. */
export function AwayRow({ absences }: { absences: ChoresPageState['absences'] }) {
	const { wg } = useWg();
	const t = useTranslations('chores.absence');
	const locale = useLocale() as Locale;
	const tEvents = useTranslations('events');
	const [first, ...rest] = absences.items;
	// Without the year even around New Year: the row says who is away soon, the sheet has the dates in full.
	const day = (iso: string) =>
		dateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: wg.timeZone })
			.format(new Date(iso))
			.replace(/\s/g, '\u00a0');
	return (
		<OpenRow
			title={t('title')}
			aside={
				first && (
					<>
						<b className="font-semibold text-foreground">{first.memberName}</b>
						<br />
						{toDayKey(first.startDate, wg.timeZone) === toDayKey(first.endDate, wg.timeZone)
							? day(first.startDate)
							: tEvents('time.range', { from: day(first.startDate), to: day(first.endDate) })}
						{rest.length > 0 && <span className="block">{t('more', { count: rest.length })}</span>}
					</>
				)
			}
			onOpen={() => absences.setOpen(true)}
		/>
	);
}
