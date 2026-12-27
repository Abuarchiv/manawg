import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
	CheckIcon,
	ChevronDownIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
} from '@/components/ui/icons';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

/** Months the menu offers, seen from today; further away the neighbours and the swipe lead. */
const MENU_MONTHS = Array.from({ length: 14 }, (_, index) => index - 1);

/**
 * The shown month as a menu between its neighbours, which keep their places at the sides: the next tap finds them where they were.
 */
export function CalendarHeader({
	month,
	today,
	onMonthChange,
}: {
	month: Date;
	today: Date;
	onMonthChange: (month: Date) => void;
}) {
	const t = useTranslations('events');
	const locale = useLocale() as Locale;
	const monthAway = (base: Date, months: number) =>
		new Date(base.getFullYear(), base.getMonth() + months, 1);
	const name = (date: Date) => dateTimeFormat(locale, { month: 'long' }).format(date);
	const neighbour = (step: -1 | 1) => {
		const target = monthAway(month, step);
		const short = dateTimeFormat(locale, { month: 'short' }).format(target);
		return (
			<Button
				variant="ghost"
				className={cn(
					'min-h-11 min-w-11 px-[8px] text-muted-foreground',
					step < 0 ? 'justify-self-start' : 'justify-self-end',
				)}
				aria-label={t(step < 0 ? 'month.previous' : 'month.next', { month: short })}
				onClick={() => onMonthChange(target)}
			>
				{step < 0 && <ChevronLeftIcon data-icon="inline-start" aria-hidden />}
				{short}
				{step > 0 && <ChevronRightIcon data-icon="inline-end" aria-hidden />}
			</Button>
		);
	};
	return (
		<div className="@container min-w-0">
			{/* With very large text the month stands above its two neighbours. */}
			<div className="-mx-2 grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center @max-[16rem]:grid-cols-2">
				{neighbour(-1)}
				<h2
					id="calendar-month-heading"
					aria-live="polite"
					aria-atomic="true"
					className="min-w-0 justify-self-center text-xl @max-[16rem]:order-first @max-[16rem]:col-span-2 @max-[21rem]:text-lg"
				>
					<DropdownMenu>
						<DropdownMenuTrigger className="flex min-h-11 min-w-0 flex-col items-center justify-center rounded-xl px-3 font-[inherit] tracking-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring active:bg-secondary">
							<span className="flex min-w-0 items-center gap-1">
								<span className="inline-block first-letter:uppercase">{name(month)}</span>
								<ChevronDownIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
							</span>
							{month.getFullYear() !== today.getFullYear() && (
								<span className="-mt-1 text-xs font-medium text-muted-foreground">
									{month.getFullYear()}
								</span>
							)}
						</DropdownMenuTrigger>
						<DropdownMenuContent align="start" className="max-h-88 w-60 max-w-(--available-width)">
							{MENU_MONTHS.map((offset) => {
								const option = monthAway(today, offset);
								const shown = option.getTime() === month.getTime();
								return (
									<DropdownMenuItem
										key={offset}
										aria-current={shown || undefined}
										onClick={() => onMonthChange(option)}
									>
										<span className="inline-block first-letter:uppercase">
											{name(option)}{' '}
											<span className="font-normal text-muted-foreground">
												{option.getFullYear()}
											</span>
										</span>
										{shown && <CheckIcon className="ml-auto" aria-hidden />}
									</DropdownMenuItem>
								);
							})}
						</DropdownMenuContent>
					</DropdownMenu>
				</h2>
				{neighbour(1)}
			</div>
		</div>
	);
}
