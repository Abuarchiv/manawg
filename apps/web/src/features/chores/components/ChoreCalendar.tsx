'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { PlanDay } from '@/features/chores/chore-week';
import { capitalised } from '@/features/chores/components/chore-cadence';
import { formatDay, longDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { shortWeekday } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import styles from './chores.module.css';
import { useLeafTurn } from './use-leaf-turn';

/** On a narrow phone the margins give way first: seven days of 44 px each, down to 320 px. */
/** On a small phone the days reach further out than the text of the page. */
const TEXT_EDGE = 'px-[calc(1.25rem-clamp(0.25rem,calc(50vw-160px),1.25rem))]';
const NARROW_WALL = 'px-[clamp(0.25rem,calc(50vw-160px),1.25rem)]';
const NARROW_LEAF = 'px-[clamp(2px,calc(50vw-158px),6px)]';
const ENTER =
	'motion-safe:animate-in motion-safe:zoom-in-0 motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.25,1.6,0.5,1)]';

type NameOf = (chore: PlanChore) => string | null;

/** Faces beside each other below a day; more people than that become a number. */
const FACES = 2;

/** Whose turn it is on the day. One that is through shows a check, one with something else on it a dot. */
function DayMark({
	day,
	nameOf,
	event,
}: {
	day: PlanDay<PlanChore>;
	nameOf: NameOf;
	event: boolean;
}) {
	const names = [...new Set(day.due.map(nameOf))];
	const people = names.filter((name) => name !== null);
	const [done] = day.done;
	const Mark = done?.unsent ? ClockIcon : CheckIcon;
	return (
		<span
			aria-hidden
			className="flex h-6 items-center justify-center -space-x-0.5 max-[350px]:-space-x-1.5"
		>
			{people.length > 0 && people.length === names.length && names.length <= FACES ? (
				people.map((name) => (
					<MemberAvatar
						key={name}
						name={name}
						size={20}
						className={cn('ring-2 ring-(--day)', ENTER)}
					/>
				))
			) : names.length > 0 ? (
				<span
					className={cn(
						'flex size-5 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background',
						ENTER,
					)}
				>
					{day.due.length}
				</span>
			) : (
				done && (
					<span
						className={cn(
							'flex size-5 items-center justify-center rounded-full bg-brand text-on-brand',
							ENTER,
						)}
					>
						<Mark className="size-3" strokeWidth={done.unsent ? 2.6 : 4} />
					</span>
				)
			)}
			{(event || day.expected.length > 0) && names.length + day.done.length === 0 && (
				<span className="size-1.5 rounded-full bg-foreground" />
			)}
		</span>
	);
}

interface CalendarProps {
	todayKey: string;
	selected: string | null;
	onSelect: (dayKey: string | null) => void;
	nameOf: NameOf;
	/** Days with an event. */
	eventDays: ReadonlySet<string>;
}

function WeekDays({
	week,
	todayKey,
	selected,
	onSelect,
	nameOf,
	eventDays,
}: CalendarProps & { week: PlanDay<PlanChore>[] }) {
	const t = useTranslations('chores.week');
	const locale = useLocale() as Locale;
	const current = selected ?? todayKey;
	return (
		<ul className="relative grid grid-cols-7 gap-x-0.5">
			{week.some((day) => day.key === current) && (
				<li
					aria-hidden
					className="absolute top-0 left-0 h-full w-[calc((100%-12px)/7)] motion-safe:transition-[translate] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.3,1.25,0.5,1)]"
					style={{
						translate: `calc(${week.findIndex((day) => day.key === current)} * (100% + 2px)) 0`,
					}}
				>
					<span className="block size-full rounded-2xl bg-secondary forced-colors:outline-2 forced-colors:-outline-offset-2" />
				</li>
			)}
			{week.map((day) => {
				const noon = `${day.key}T12:00:00Z`;
				const active = day.key === current;
				const today = day.key === todayKey;
				const label = longDay(noon, locale, 'UTC');
				return (
					<li key={day.key} className="relative min-w-0">
						<button
							type="button"
							tabIndex={0}
							aria-pressed={day.key === selected}
							aria-current={today ? 'date' : undefined}
							aria-label={t('day', {
								day: today ? t('today', { day: label }) : label,
								open: day.due.length,
								done: day.done.length,
								expected: day.expected.length,
								event: eventDays.has(day.key) ? 'yes' : 'no',
							})}
							onClick={() => onSelect(day.key === selected ? null : day.key)}
							className={cn(
								active ? '[--day:var(--secondary)]' : '[--day:var(--background)]',
								'flex w-full min-w-0 flex-col items-center rounded-2xl pt-1.5 pb-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset active:opacity-80',
							)}
						>
							<span className="text-xs font-medium text-muted-foreground">
								{shortWeekday(new Date(noon), locale, 'UTC')}
							</span>
							<span
								className={cn(
									'flex size-[min(1.75rem,8vw)] items-center justify-center rounded-full text-body font-semibold',
									today && 'bg-brand text-on-brand',
									day.key < todayKey && day.due.length === 0 && 'text-muted-foreground',
								)}
							>
								{Number(day.key.slice(8))}
							</span>
							<DayMark day={day} nameOf={nameOf} event={eventDays.has(day.key)} />
						</button>
					</li>
				);
			})}
		</ul>
	);
}

/**
 * The week in one narrow line: whose turn it is on every day, and a dot for an event or a
 * round to come. A tap on a day narrows the plan to it, a swipe or the arrow to the next week.
 */
export function ChoreCalendar({
	weeks,
	turned,
	onTurn,
	action,
	...days
}: CalendarProps & {
	weeks: PlanDay<PlanChore>[][];
	/** The next week is in front. */
	turned: boolean;
	onTurn: (turned: boolean) => void;
	/** The way to the whole month. */
	action: ReactNode;
}) {
	const t = useTranslations('chores.week');
	const locale = useLocale() as Locale;
	const blockRef = useRef<HTMLDivElement>(null);
	const { leafRef, handlers } = useLeafTurn(turned, onTurn);

	/** The pressed arrow goes away with its leaf, so the focus moves on to the arrow that turns back. */
	function turnByArrow(next: boolean) {
		onTurn(next);
		requestAnimationFrame(() =>
			blockRef.current
				?.querySelector<HTMLElement>(':scope > :not([inert]) [data-turn]')
				?.focus({ preventScroll: true }),
		);
	}

	return (
		<section aria-label={t('label')} className={cn('relative -mx-5', NARROW_WALL, styles.wall)}>
			<div ref={blockRef} className="relative grid touch-pan-y" {...handlers}>
				{weeks.map((week, index) => {
					const front = index === 0;
					const hidden = front === turned;
					// The month of today, otherwise the one most days of the week belong to.
					const named = week.find((day) => day.key === days.todayKey) ?? week[3];
					return (
						<div
							key={week[0]?.key}
							ref={front ? leafRef : undefined}
							inert={hidden}
							className={cn(
								'col-start-1 row-start-1 min-w-0 bg-background',
								NARROW_LEAF,
								front && 'z-10',
								front && styles.leaf,
								front && turned && styles.turned,
							)}
						>
							<div className={cn('mb-1 flex min-w-0 items-center', TEXT_EDGE)}>
								<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
									<p className="-ml-0.5 text-body font-semibold">
										{named &&
											capitalised(
												formatDay(`${named.key}T12:00:00Z`, locale, 'UTC', { month: 'long' }),
											)}
									</p>
									{action}
								</div>
								{/* Apart from the button: the arrow turns the week and does not open the calendar. */}
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={t(front ? 'next' : 'previous')}
									data-turn
									onClick={() => turnByArrow(front)}
								>
									{front ? <ChevronRightIcon aria-hidden /> : <ChevronLeftIcon aria-hidden />}
								</Button>
							</div>
							<WeekDays week={week} {...days} />
						</div>
					);
				})}
			</div>
		</section>
	);
}
