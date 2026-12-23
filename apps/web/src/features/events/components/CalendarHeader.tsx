import { CalendarDays, Check, List } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

export type CalendarView = 'agenda' | 'month';

/** Months the menu offers, seen from today; further away the neighbours and the swipe lead. */
const MENU_MONTHS = Array.from({ length: 14 }, (_, index) => index - 1);

/**
 * The shown month as a menu and the way to the other view. Above the grid the month stands between
 * its neighbours, which keep their places at the sides: the next tap finds them where they were.
 */
export function CalendarHeader({
	month,
	today,
	view,
	onMonthChange,
	onViewChange,
}: {
	month: Date;
	today: Date;
	view: CalendarView;
	onMonthChange: (month: Date) => void;
	onViewChange: (view: CalendarView) => void;
}) {
	const t = useTranslations('events');
	const locale = useLocale() as Locale;
	const monthAway = (base: Date, months: number) =>
		new Date(base.getFullYear(), base.getMonth() + months, 1);
	const isThisMonth = month.getTime() === monthAway(today, 0).getTime();
	const name = (date: Date) => dateTimeFormat(locale, { month: 'long' }).format(date);
	const inGrid = view === 'month';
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
				{short}
			</Button>
		);
	};
	return (
		<div className="@container min-w-0">
			<div className="flex min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-1 @max-[21rem]:gap-x-1">
				{/* With very large text the month stands above its two neighbours. */}
				<div
					className={cn(
						'min-w-0',
						inGrid
							? '-ml-2 grid grow basis-44 grid-cols-[auto_minmax(0,1fr)_auto] items-center @max-[16rem]:basis-full @max-[16rem]:grid-cols-2'
							: 'mr-auto',
					)}
				>
					{inGrid && neighbour(-1)}
					<h2
						id="calendar-month-heading"
						aria-live="polite"
						aria-atomic="true"
						className={cn(
							'min-w-0',
							inGrid
								? 'justify-self-center text-xl @max-[16rem]:order-first @max-[16rem]:col-span-2 @max-[21rem]:text-lg'
								: 'text-2xl @max-[21rem]:text-xl',
						)}
					>
						<DropdownMenu>
							<DropdownMenuTrigger
								className={cn(
									'flex min-h-11 min-w-0 rounded-full bg-secondary font-[inherit] tracking-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring active:bg-accent',
									inGrid
										? 'flex-col items-center justify-center px-3'
										: 'items-center gap-1.5 px-4',
								)}
							>
								<span className="inline-block first-letter:uppercase">{name(month)}</span>
								{month.getFullYear() !== today.getFullYear() && (
									<span
										className={cn(
											'font-medium text-muted-foreground',
											inGrid ? '-mt-1 text-xs' : 'text-base @max-[21rem]:text-xs',
										)}
									>
										{month.getFullYear()}
									</span>
								)}
							</DropdownMenuTrigger>
							<DropdownMenuContent
								align="start"
								className="max-h-88 w-60 max-w-(--available-width)"
							>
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
											{shown && <Check className="ml-auto" aria-hidden />}
										</DropdownMenuItem>
									);
								})}
							</DropdownMenuContent>
						</DropdownMenu>
					</h2>
					{inGrid && neighbour(1)}
				</div>
				{!inGrid && !isThisMonth && (
					<Button
						variant="secondary"
						className="shrink-0"
						onClick={() => onMonthChange(monthAway(today, 0))}
					>
						{t('page.today')}
					</Button>
				)}
				<Button
					variant="secondary"
					className="shrink-0"
					onClick={() => onViewChange(inGrid ? 'agenda' : 'month')}
				>
					{inGrid ? (
						<List data-icon="inline-start" className="@max-[21rem]:hidden" aria-hidden />
					) : (
						isThisMonth && (
							<CalendarDays data-icon="inline-start" className="@max-[18rem]:hidden" aria-hidden />
						)
					)}
					{t(inGrid ? 'page.agenda' : 'page.month')}
				</Button>
			</div>
		</div>
	);
}
