import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { RowText } from './parts';

/** A Friday, a Saturday and a Monday; the month is never shown. */
const EVENTS = [
	['dinner', new Date(2026, 5, 12, 19), 'pizza', 'Mika'],
	['birthday', new Date(2026, 5, 13, 20), 'cake', 'Emma'],
	['heating', new Date(2026, 5, 15, 10), 'radiator', 'Lea'],
] as const;

/** The dates of the week; the tapped one stands on the ticket. */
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
				<div
					key={id}
					className="relative isolate flex min-h-64 flex-col overflow-hidden rounded-2xl bg-[#7cc2ff] px-5 pt-4.5 pb-5 text-[#0a2540] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-300"
				>
					<span className="text-body font-semibold first-letter:uppercase">
						{format(start, { weekday: 'long' })}
					</span>
					<span className="text-[2.75rem] leading-[1.05] font-extrabold tracking-[-0.045em]">
						{time(start)}
					</span>
					<span
						aria-hidden
						className="relative -mx-5 my-4 border-t-2 border-dashed border-[#0a2540]/40 before:absolute before:-top-3 before:-left-3 before:size-6 before:rounded-full before:bg-background after:absolute after:-top-3 after:-right-3 after:size-6 after:rounded-full after:bg-background"
					/>
					<span className="max-w-[62%] text-[length:min(1.75rem,8.5cqw)] leading-[1.08] font-extrabold tracking-[-0.035em] break-words hyphens-auto @max-[14rem]:max-w-full">
						{t(id)}
					</span>
					<span className="max-w-[62%] text-body font-medium @max-[14rem]:max-w-full">
						{t(`${id}Where`)}
					</span>
					<span className="mt-auto flex max-w-[62%] items-center gap-2 pt-3 text-meta font-medium @max-[14rem]:max-w-full">
						<MemberAvatar name={person} size={26} />
						{t('by', { name: person })}
					</span>
					<span
						aria-hidden
						className="absolute -right-10 -bottom-6 -z-10 origin-bottom-right @max-[14rem]:hidden @max-[19rem]:scale-80 motion-safe:animate-story-thing"
					>
						<ThingPhoto thing={thing} box={208} className="thing-shadow" />
					</span>
				</div>
			</div>
			<ul className="-mx-2 flex flex-col">
				{EVENTS.map((event) => {
					const [key, date] = event;
					return (
						<li key={key} className="@container">
							<button
								type="button"
								data-slot="item"
								aria-pressed={key === id}
								onClick={() => setOpen(event)}
								className={cn(
									'flex w-full min-w-0 items-center gap-3.5 rounded-2xl px-2 py-2 text-left @max-[14rem]:gap-2.5 @max-[9rem]:flex-wrap outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring',
									key === id && 'bg-secondary',
								)}
							>
								<span
									className={cn(
										'flex size-13 shrink-0 flex-col items-center justify-center rounded-xl leading-none @max-[14rem]:size-11',
										key === id ? 'bg-yellow text-on-yellow' : 'bg-secondary',
									)}
								>
									<span className="text-xs font-medium">{format(date, { weekday: 'short' })}</span>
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
