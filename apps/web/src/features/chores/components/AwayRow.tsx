'use client';

import { useLocale, useTranslations } from 'next-intl';
import { OpenRow } from '@/components/wg/Fold';
import { formatShortDateRange } from '@/core/utils/time';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import type { Locale } from '@/shared/i18n/locale';

/** Who is away soon, below the plan; a tap opens the list and the form. */
export function AwayRow({ absences }: { absences: ChoresPageState['absences'] }) {
	const t = useTranslations('chores.absence');
	const locale = useLocale() as Locale;
	const [first, ...rest] = absences.items;
	return (
		<OpenRow
			title={t('title')}
			aside={
				first && (
					<>
						<b className="font-semibold text-foreground">
							{first.memberName}
							{rest.length > 0 && t('more', { count: rest.length })}
						</b>{' '}
						<span className="whitespace-nowrap">
							{formatShortDateRange(first.startDate, first.endDate, locale)}
						</span>
					</>
				)
			}
			onOpen={() => absences.setOpen(true)}
		/>
	);
}
