import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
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

export type CalendarView = 'agenda' | 'month';

/** Months the menu offers, seen from today; further away the arrows and the swipe lead. */
const MENU_MONTHS = Array.from({ length: 14 }, (_, index) => index - 1);

/** The shown month as a menu, the ways to other months and to the other view. */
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
	return (
		<div className="@container min-w-0">
			<div className="flex min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-1 @max-[21rem]:gap-x-1">
				<h2
					id="calendar-month-heading"
					aria-live="polite"
					aria-atomic="true"
					className="mr-auto min-w-0 text-2xl @max-[21rem]:text-xl"
				>
					<DropdownMenu>
						<DropdownMenuTrigger className="-ml-1.5 flex min-h-11 min-w-0 items-center gap-1.5 rounded-xl px-1.5 font-[inherit] tracking-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring active:bg-secondary">
							<span className="inline-block first-letter:uppercase">{name(month)}</span>
							{month.getFullYear() !== today.getFullYear() && (
								<span className="text-base font-medium text-muted-foreground @max-[21rem]:text-xs">
									{month.getFullYear()}
								</span>
							)}
							<ChevronDown
								className="size-5 text-muted-foreground @max-[21rem]:hidden"
								strokeWidth={2.4}
								aria-hidden
							/>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="start" className="max-h-88 min-w-60">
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
				{view === 'month' && (
					<div className="flex shrink-0">
						<Button
							variant="ghost"
							size="icon"
							onClick={() => onMonthChange(monthAway(month, -1))}
							aria-label={t('month.previous')}
						>
							<ChevronLeft className="size-6" aria-hidden />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							onClick={() => onMonthChange(monthAway(month, 1))}
							aria-label={t('month.next')}
						>
							<ChevronRight className="size-6" aria-hidden />
						</Button>
					</div>
				)}
				{view === 'agenda' && !isThisMonth && (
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
					onClick={() => onViewChange(view === 'month' ? 'agenda' : 'month')}
				>
					{view === 'agenda' && isThisMonth && (
						<CalendarDays data-icon="inline-start" className="@max-[18rem]:hidden" aria-hidden />
					)}
					{view === 'month' ? t('page.agenda') : t('page.month')}
				</Button>
			</div>
		</div>
	);
}
