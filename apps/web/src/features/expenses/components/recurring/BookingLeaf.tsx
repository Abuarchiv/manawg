import { useLocale } from 'next-intl';
import { CalendarOffIcon } from '@/components/ui/icons';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { cn } from '@/shared/lib/cn';

/** Day and month of a booking as a small calendar leaf; without a date nothing gets booked. */
export function BookingLeaf({
	iso,
	withYear = false,
	className,
}: {
	iso: string | null;
	/** For bookings a year or more apart. */
	withYear?: boolean;
	className?: string;
}) {
	const locale = useLocale();
	const part = (options: Intl.DateTimeFormatOptions) =>
		iso && dateTimeFormat(locale, { ...options, timeZone: 'Europe/Berlin' }).format(new Date(iso));
	return (
		<span
			aria-hidden
			className={cn(
				'flex min-h-[57px] min-w-[53px] shrink-0 flex-col items-center justify-center rounded-lg bg-secondary px-1.5 py-1 text-center',
				className,
			)}
		>
			{iso ? (
				<>
					<span className="text-xl leading-none font-bold tracking-tight">
						{part({ day: 'numeric' })}
					</span>
					<span className="pt-1 text-xs leading-none">
						{part({ month: 'short', ...(withYear ? { year: '2-digit' as const } : {}) })}
					</span>
				</>
			) : (
				<CalendarOffIcon className="size-5.5 text-muted-foreground" />
			)}
		</span>
	);
}
