import { useLocale } from 'next-intl';
import { CalendarOffIcon } from '@/components/ui/icons';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { cn } from '@/shared/lib/cn';

const PAGE = 'absolute h-[10.8em] w-[9.8em] rounded-[1.7em]';
const RING =
	'absolute -top-[0.8em] h-[1.6em] w-[0.6em] rounded-full bg-linear-to-r from-[#8d8d8a] via-[#f6f6f4] to-[#8b8b87] shadow-[0_0.1em_0.2em_rgb(40_30_0/0.35)]';

/**
 * Top page of a small wall calendar with one day on it. Another day drops in as a new page; the
 * pages below take the text colour around them.
 */
export function WallLeaf({ day, compact }: { day: Date | null; compact: boolean }) {
	const locale = useLocale();
	return (
		// Everything is measured in em, so a narrow phone shrinks the calendar as a whole.
		<span
			aria-hidden
			className={cn(
				'relative block h-[13em] w-[11.9em] shrink-0',
				compact ? 'text-[7px] max-[350px]:text-[6px]' : 'text-[10px] max-[350px]:text-[8.6px]',
			)}
		>
			<span
				className={cn(
					PAGE,
					'top-[1.6em] left-[0.7em] -rotate-8 bg-[color-mix(in_oklab,currentColor_34%,#fff)] shadow-[0_0.4em_0.9em_rgb(20_20_10/0.2)] dark:bg-current/60',
				)}
			/>
			<span
				className={cn(
					PAGE,
					'top-[1.6em] left-[0.9em] rotate-[0.5deg] bg-[color-mix(in_oklab,currentColor_14%,#fff)] shadow-[0_0.1em_0.4em_rgb(20_20_10/0.2)] dark:bg-current',
				)}
			/>
			<span
				key={day?.getTime()}
				className={cn(
					PAGE,
					'top-[1.1em] left-[1.5em] flex rotate-[7.5deg] flex-col bg-[#fdf7ea] text-[#1d1d1b] shadow-[0_0.5em_1em_rgb(20_20_10/0.3),inset_0_-0.2em_0.4em_rgb(120_95_50/0.2)] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] animate-in fade-in-0 slide-in-from-top-6 spin-in-6',
				)}
			>
				<span className={cn(RING, 'left-[1.5em]')} />
				<span className={cn(RING, 'right-[1.5em]')} />
				<span className="flex h-[3.4em] shrink-0 items-center justify-center rounded-t-[inherit] bg-yellow pt-[0.4em]">
					{day && (
						<span className="block text-[1.4em] leading-none font-bold tracking-[-0.02em] first-letter:uppercase">
							{dateTimeFormat(locale, { month: 'long' }).format(day)}
						</span>
					)}
				</span>
				<span className="flex flex-1 items-center justify-center pb-[0.2em]">
					{day ? (
						<span className="text-[5.3em] leading-none font-extrabold tracking-[-0.06em]">
							{day.getDate()}
						</span>
					) : (
						<CalendarOffIcon className="size-[3.6em] opacity-60" />
					)}
				</span>
			</span>
		</span>
	);
}
