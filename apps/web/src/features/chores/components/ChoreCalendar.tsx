'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { type PlanDay, weekdayIndex } from '@/features/chores/chore-week';
import { capitalised } from '@/features/chores/components/chore-cadence';
import { formatDay, longDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { choreThing } from '@/shared/things';
import styles from './chores.module.css';
import { useLeafTurn } from './use-leaf-turn';

/** On a narrow phone the margins give way first: seven days of 44 px each, down to 320 px. */
const NARROW_WALL = 'px-[clamp(0.25rem,calc(50vw-160px),1.25rem)]';
const NARROW_LEAF = 'px-[clamp(2px,calc(50vw-158px),6px)]';
/** Two things lean against each other; a single one stands in the middle. */
const PILE = ['-translate-x-1.5 -translate-y-1.5 -rotate-8', 'translate-x-1.5 rotate-6'];

const ENTER =
	'motion-safe:animate-in motion-safe:zoom-in-0 motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.25,1.6,0.5,1)]';

type NameOf = (chore: PlanChore) => string | null;

/**
 * What still waits has the place. A day that is through shows one thing with a check over its
 * corner, a day the rhythm will reach a paler one.
 */
function DayThings({ day, active }: { day: PlanDay<PlanChore>; active: boolean }) {
	const [state, chores, box] = day.due.length
		? (['due', day.due.slice(0, 2), day.due.length > 1 ? 34 : 42] as const)
		: day.done.length
			? (['done', day.done.slice(-1), 36] as const)
			: (['expected', day.expected.slice(0, 1), 30] as const);
	const Mark = chores[0]?.unsent ? ClockIcon : CheckIcon;
	return (
		<span className="relative flex h-[40px] w-full items-end justify-center">
			{chores.map((chore, index) => (
				<span
					key={chore.id}
					className={cn(
						'absolute bottom-0 flex motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:fade-in motion-safe:duration-300',
						state === 'expected' && !active && 'opacity-50',
						chores.length > 1 && PILE[index],
					)}
				>
					<ThingPhoto
						thing={choreThing(chore.title)}
						box={box}
						className="dark:drop-shadow-[0_0_3px_rgb(255_255_255/0.4)]"
					/>
					{state === 'done' && (
						<span
							className={cn(
								'absolute -right-[8px] -bottom-[6px] flex size-[20px] items-center justify-center rounded-full bg-yellow text-on-yellow ring-2 ring-card dark:ring-accent',
								active && 'bg-on-yellow text-yellow ring-yellow dark:ring-yellow',
								ENTER,
							)}
						>
							<Mark
								className={chore.unsent ? 'size-[14px]' : 'size-[12px]'}
								strokeWidth={chore.unsent ? 2.6 : 4}
							/>
						</span>
					)}
				</span>
			))}
		</span>
	);
}

/** Whose turn it is: the face for one chore, a number for more. A day that is through shows who did it. */
function DayMark({
	day,
	active,
	nameOf,
}: {
	day: PlanDay<PlanChore>;
	active: boolean;
	nameOf: NameOf;
}) {
	const [first, second] = day.due;
	const owner = first && !second && nameOf(first);
	const names = first
		? owner
			? [owner]
			: []
		: [...new Set(day.done.map((chore) => chore.lastCompletedByName))].slice(0, 2);
	return (
		<span className="mt-1.5 flex h-5 items-center justify-center -space-x-1.5">
			{first && !owner ? (
				<span
					className={cn(
						'flex size-5 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background',
						active && 'bg-on-yellow text-yellow',
						ENTER,
					)}
				>
					{day.due.length}
				</span>
			) : (
				names.map(
					(name) => name && <MemberAvatar key={name} name={name} size={20} className={ENTER} />,
				)
			)}
		</span>
	);
}

interface CalendarProps {
	todayKey: string;
	selected: string | null;
	onSelect: (dayKey: string | null) => void;
	nameOf: NameOf;
}

function WeekDays({
	week,
	todayKey,
	selected,
	onSelect,
	nameOf,
}: CalendarProps & { week: PlanDay<PlanChore>[] }) {
	const t = useTranslations('chores.week');
	const locale = useLocale() as Locale;
	const current = selected ?? todayKey;
	return (
		<ul className="relative grid grid-cols-7">
			{week.some((day) => day.key === current) && (
				<li
					aria-hidden
					className="absolute inset-y-0 left-0 w-1/7 px-0.5 motion-safe:transition-[translate] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.3,1.25,0.5,1)]"
					style={{ translate: `${weekdayIndex(current) * 100}% 0` }}
				>
					<span className="block size-full rounded-2xl bg-yellow" />
				</li>
			)}
			{week.map((day) => {
				const noon = `${day.key}T12:00:00Z`;
				const active = day.key === current;
				const today = day.key === todayKey;
				const label = longDay(noon, locale);
				return (
					<li key={day.key} className="relative min-w-0">
						<button
							type="button"
							aria-pressed={day.key === selected}
							aria-current={today ? 'date' : undefined}
							aria-label={t('day', {
								day: today ? t('today', { day: label }) : label,
								open: day.due.length,
								done: day.done.length,
								expected: day.expected.length,
							})}
							onClick={() => onSelect(day.key === selected ? null : day.key)}
							className={cn(
								'flex w-full min-w-0 flex-col items-center rounded-2xl pt-2 pb-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-92',
								active && 'text-on-yellow',
							)}
						>
							<span className={cn('text-xs font-medium', !active && 'text-muted-foreground')}>
								{formatDay(noon, locale, { weekday: 'short' }).replace('.', '')}
							</span>
							<span
								className={cn(
									'mb-1 flex h-6.5 w-[min(1.625rem,100%)] items-center justify-center rounded-full text-[min(1.0625rem,7vw)] font-bold',
									today && !active && 'bg-foreground text-background',
									day.key < todayKey && day.due.length === 0 && !active && 'text-muted-foreground',
								)}
							>
								{Number(day.key.slice(8))}
							</span>
							<span aria-hidden className="w-full">
								<DayThings day={day} active={active} />
								<DayMark day={day} active={active} nameOf={nameOf} />
							</span>
						</button>
					</li>
				);
			})}
		</ul>
	);
}

/**
 * The week hangs on the wall: every day holds the things that are due on it and whose turn it is. A
 * tap on a day narrows the plan to it, the leaf turns to the next week.
 */
export function ChoreCalendar({
	weeks,
	...days
}: CalendarProps & { weeks: PlanDay<PlanChore>[][] }) {
	const t = useTranslations('chores.week');
	const locale = useLocale() as Locale;
	const [turned, setTurned] = useState(false);
	const blockRef = useRef<HTMLDivElement>(null);
	const { leafRef, handlers } = useLeafTurn(turned, turn);

	function turn(next: boolean) {
		// The picked day is on the leaf that leaves.
		days.onSelect(null);
		setTurned(next);
	}

	/** The pressed arrow goes away with its leaf, so the focus moves on to the arrow that turns back. */
	function turnByArrow(next: boolean) {
		turn(next);
		requestAnimationFrame(() =>
			blockRef.current
				?.querySelector<HTMLElement>(':scope > :not([inert]) [data-turn]')
				?.focus({ preventScroll: true }),
		);
	}

	return (
		<section
			aria-label={t('label')}
			// Safari on the iPhone clips at the lower edge as well: the shadow needs its room inside.
			className={cn('relative -mx-5 -mb-5 pt-3 pb-8', NARROW_WALL, styles.wall)}
		>
			<div ref={blockRef} className="relative grid touch-pan-y" {...handlers}>
				<div
					aria-hidden
					className={cn(
						'col-start-1 row-start-1 rounded-[1.25rem] bg-card [--sheet-edge:#d5cca8] [--sheet:#fffdf4] dark:bg-accent dark:[--sheet-edge:#505054] dark:[--sheet:#1a1a1b]',
						styles.block,
					)}
				/>
				{weeks.map((week, index) => {
					const front = index === 0;
					const hidden = front === turned;
					return (
						<div
							key={week[0]?.key}
							ref={front ? leafRef : undefined}
							inert={hidden}
							className={cn(
								'col-start-1 row-start-1 min-w-0 rounded-[1.25rem] pt-3.5 pb-2',
								NARROW_LEAF,
								front && 'z-10 bg-card dark:bg-accent',
								front && styles.leaf,
								front && turned && styles.turned,
							)}
						>
							<div className="mb-1 grid grid-cols-[2.25rem_1fr_2.25rem] items-center">
								{/* The month most days of the week belong to. */}
								<p className="col-start-2 text-center text-[0.9375rem] font-semibold">
									{week[3] &&
										capitalised(
											formatDay(`${week[3].key}T12:00:00Z`, locale, {
												month: 'long',
												year: 'numeric',
											}),
										)}
								</p>
								<Button
									variant="ghost"
									size="icon-sm"
									className={cn('row-start-1', front ? 'col-start-3' : 'col-start-1')}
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
				{['left-[14%]', 'left-[84%]'].map((place) => (
					<span
						key={place}
						aria-hidden
						className={cn(
							'absolute -top-3 z-20 h-6 w-2 -translate-x-1/2 [--hole:#4a3a10] dark:[--hole:#0b0b0b]',
							place,
							styles.ring,
						)}
					/>
				))}
			</div>
		</section>
	);
}
