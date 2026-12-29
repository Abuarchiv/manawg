import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatMoney } from '@/core/utils/money';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import type { Locale } from '@/shared/i18n/locale';
import { RowPicture, RowText } from './parts';

/** Cents per month; the licence fee is paid every three months. */
const COSTS = [
	['internet', 'router', 2999],
	['power', 'bulb', 8400],
	['licence', 'remote', 1836],
] as const;
const FLATMATES = 4;

/** What the flat pays every month, together or for each person. */
export function RecurringPreview() {
	const t = useTranslations('entry.preview.recurring');
	const locale = useLocale() as Locale;
	const [view, setView] = useState<'all' | 'each'>('all');
	const parts = view === 'each' ? FLATMATES : 1;
	const money = (cents: number) =>
		formatMoney(Math.round(cents / parts), DEFAULT_CURRENCY, { locale });
	return (
		<>
			<ToggleGroup
				variant="segmented"
				aria-label={t('view')}
				value={[view]}
				onValueChange={([next]) => (next === 'all' || next === 'each') && setView(next)}
			>
				<ToggleGroupItem value="all">{t('all')}</ToggleGroupItem>
				<ToggleGroupItem value="each">{t('each')}</ToggleGroupItem>
			</ToggleGroup>
			<p aria-live="polite" className="@container flex flex-col">
				<span className="text-body font-medium">{t('month')}</span>
				<span
					key={view}
					className="text-[length:min(2.75rem,17cqw)] leading-tight font-cut motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-250"
				>
					{money(COSTS.reduce((sum, [, , cents]) => sum + cents, 0))}
				</span>
			</p>
			<ul className="-mx-5 flex flex-col">
				{COSTS.map(([id, thing, cents]) => (
					<li key={id} className="@container flex min-w-0 items-center gap-3.5 px-5 py-2">
						<RowPicture thing={thing} />
						<RowText title={t(id)}>{t(`${id}When`)}</RowText>
						<span className="shrink-0 text-body font-semibold">{money(cents)}</span>
					</li>
				))}
			</ul>
		</>
	);
}
