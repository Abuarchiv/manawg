import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { LEAD_CARD, LeadPhoto, PersonPanel } from '@/components/wg/lead-card';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { dateTimeFormat, shortWeekday } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { RowText } from './parts';

/** A Friday, a Saturday and a Monday; the month is never shown. */
const EVENTS = [
	['dinner', new Date(2026, 5, 12, 19), 'pizza', 'Mika'],
	['birthday', new Date(2026, 5, 13, 20), 'cake', 'Emma'],
	['heating', new Date(2026, 5, 15, 10), 'radiator', 'Lea'],
] as const;

/** The dates of the week; the tapped one stands on the card. */
export function CalendarPreview() {
	const t = useTranslations('entry.preview.calendar');
	const locale = useLocale() as Locale;
	const [open, setOpen] = useState<(typeof EVENTS)[number]>(EVENTS[0]);
	const [id, start, thing, person] = open;
	const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
		dateTimeFormat(locale, options).format(date).replace('.', '');
	const time = (date: Date) => format(date, { hour: '2-digit', minute: '2-digit' });
	return (
		<>
			<div aria-live="polite" className="@container">
				<PersonPanel name={person}>
					<div
						key={id}
						className={cn(
							LEAD_CARD,
							'motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300',
						)}
					>
						<span className="text-meta text-muted-foreground first-letter:uppercase">
							{format(start, { weekday: 'long' })}
						</span>
						<span className="text-2xl font-cut">{time(start)}</span>
						<span className="max-w-[58%] text-body font-semibold break-words hyphens-auto @max-[14rem]:max-w-full">
							{t(id)}
						</span>
						<span className="max-w-[58%] text-meta text-muted-foreground @max-[14rem]:max-w-full">
							{t(`${id}Where`)}
						</span>
						<span className="mt-auto flex max-w-[58%] items-center gap-2 pt-3 text-meta font-medium @max-[14rem]:max-w-full">
							<MemberAvatar name={person} size={32} />
							{t('by', { name: person })}
						</span>
						<LeadPhoto thing={thing} className="motion-safe:animate-story-thing" />
					</div>
				</PersonPanel>
			</div>
			<ul className="-mx-2 flex flex-col">
				{EVENTS.map((event) => {
					const [key, date] = event;
					return (
						<li key={key} className="@container">
							<button
								type="button"
								tabIndex={0}
								data-slot="item"
								aria-pressed={key === id}
								onClick={() => setOpen(event)}
								className={cn(
									'flex w-full min-w-0 items-center gap-3 rounded-2xl px-2 py-2 text-left @max-[14rem]:gap-2.5 @max-[9rem]:flex-wrap outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring',
									key === id && 'bg-secondary',
								)}
							>
								<span
									className={cn(
										'flex size-12 shrink-0 flex-col items-center justify-center rounded-xl leading-none @max-[14rem]:size-11',
										key === id ? 'bg-brand text-on-brand' : 'bg-secondary',
									)}
								>
									<span className="text-xs font-medium">{shortWeekday(date, locale)}</span>
									<b className="text-lg font-bold">{date.getDate()}</b>
								</span>
								<RowText title={t(key)}>{time(date)}</RowText>
							</button>
						</li>
					);
				})}
			</ul>
		</>
	);
}
