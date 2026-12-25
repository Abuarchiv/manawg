import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef } from 'react';
import { CalendarIcon } from '@/components/ui/icons';
import { FAR_MS, useDayText } from '@/core/hooks/use-day-text';
import { PICKER_OVERLAY } from '@/features/events/components/PickerText';
import { SELECTED_DAY } from '@/features/events/components/selected';
import { isSameDay } from '@/features/events/event-display';
import { toDatetimeLocalValue } from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

const TILES = 7;
const TILE =
	'flex min-h-15 min-w-13 shrink-0 flex-col items-center justify-center rounded-lg px-2 outline-none select-none has-focus-visible:ring-3 has-focus-visible:ring-ring focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:active:scale-[0.94]';
const small = 'text-xs font-medium first-letter:uppercase';

const inputValue = (date: Date) => toDatetimeLocalValue(date).slice(0, 10);

/** The day of an event: the next week as tiles, every other day through the native date picker. */
export function DayStrip({
	id,
	label,
	visibleLabel,
	value,
	onChange,
	disabled,
	invalid,
	describedBy,
	children,
}: {
	id: string;
	label: string;
	/** Shown when it says more than the tiles do: a series starts on this day. */
	visibleLabel: boolean;
	/** `YYYY-MM-DD`, empty while no day is chosen. */
	value: string;
	onChange: (day: string) => void;
	disabled: boolean;
	invalid: boolean;
	describedBy: string | undefined;
	children?: ReactNode;
}) {
	const t = useTranslations('events.form');
	const locale = useLocale() as Locale;
	const dayText = useDayText();
	const stripRef = useRef<HTMLDivElement>(null);
	const today = new Date();
	const days = Array.from(
		{ length: TILES },
		(_, index) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + index),
	);
	const selected = value ? new Date(`${value}T00:00`) : null;
	const inStrip = selected !== null && days.some((day) => isSameDay(day, selected));
	const weekday = (day: Date) =>
		dateTimeFormat(locale, { weekday: 'short' }).format(day).replace('.', '');
	const near = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

	// The chosen day may lie beyond the edge on a narrow phone.
	useEffect(() => {
		const strip = stripRef.current;
		const tile = value && strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
		if (strip && tile) strip.scrollLeft = tile.offsetLeft - strip.clientWidth / 2 + 26;
	}, [value]);

	return (
		<fieldset disabled={disabled} className="min-w-0">
			<legend className={visibleLabel ? 'mb-2 text-meta text-muted-foreground' : 'sr-only'}>
				{label}
			</legend>
			{/* A large text size leaves the tiles no room next to the way to other days. */}
			<div className="flex min-w-0 gap-1.5 @max-[14rem]:flex-col">
				<div
					ref={stripRef}
					className="relative -my-1 -ml-5 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 pl-5 [scrollbar-width:none] @max-[14rem]:-mr-5 @max-[14rem]:flex-none @max-[14rem]:pr-5"
				>
					{days.map((day, index) => {
						const pressed = selected !== null && isSameDay(day, selected);
						return (
							<button
								key={day.getTime()}
								type="button"
								tabIndex={0}
								aria-pressed={pressed}
								aria-label={dayText(day)}
								onClick={() => onChange(inputValue(day))}
								className={cn(TILE, pressed ? SELECTED_DAY : 'bg-secondary')}
							>
								<span className={small}>
									{index < 2 ? near.format(index, 'day') : weekday(day)}
								</span>
								<span className="text-2xl leading-6 font-cut">{day.getDate()}</span>
							</button>
						);
					})}
				</div>
				<span
					className={cn(
						TILE,
						'relative w-20 text-center @max-[14rem]:w-full',
						selected && !inStrip ? SELECTED_DAY : 'bg-secondary',
						invalid && 'ring-2 ring-destructive',
					)}
				>
					<span aria-hidden className="flex flex-col items-center">
						{selected && !inStrip ? (
							<>
								<span className={small}>
									{Math.abs(selected.getTime() - today.getTime()) > FAR_MS
										? selected.getFullYear()
										: weekday(selected)}
								</span>
								<span className="text-base leading-6 font-bold whitespace-nowrap">
									{dateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(selected)}
								</span>
							</>
						) : (
							<>
								<CalendarIcon className="mb-1 size-5" />
								<span className="text-xs leading-3.5 font-medium">{t('otherDay')}</span>
							</>
						)}
					</span>
					<input
						id={id}
						type="date"
						value={value}
						aria-label={label}
						aria-invalid={invalid || undefined}
						aria-describedby={describedBy}
						onChange={(event) => onChange(event.target.value)}
						required
						className={PICKER_OVERLAY}
					/>
				</span>
			</div>
			{children}
		</fieldset>
	);
}
