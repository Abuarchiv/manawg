'use client';

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type PointerEvent, useRef, useState } from 'react';
import { Switch } from '@/components/animate-ui/components/base/switch';
import { haptic } from '@/shared/lib/haptics';

const DEFAULT_START = 22;
const DEFAULT_END = 7;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
/** The strip runs from noon to noon, so a night is one piece in the middle. */
const FIRST_HOUR = 12;

interface Range {
	start: number;
	end: number;
}

const label = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
/** Hours around the clock from one hour to another. */
const distance = (from: number, to: number) => (to - from + 24) % 24;

function HourSelect({
	title,
	ariaLabel,
	value,
	onChange,
}: {
	title: string;
	ariaLabel: string;
	value: number;
	onChange: (hour: number) => void;
}) {
	return (
		<div className="min-w-0">
			<span className="block text-xs opacity-70">{title}</span>
			<span className="relative flex items-center gap-1">
				<select
					value={value}
					onChange={(event) => onChange(Number(event.target.value))}
					aria-label={ariaLabel}
					className="-ml-1 min-h-12 appearance-none rounded-lg bg-transparent pr-[1.75rem] pl-1 text-[min(2.25rem,22cqw)]! font-extrabold outline-none focus-visible:ring-3 focus-visible:ring-yellow"
				>
					{HOURS.map((hour) => (
						<option key={hour} value={hour} className="bg-[Canvas] text-base text-[CanvasText]">
							{label(hour)}
						</option>
					))}
				</select>
				<ChevronDown className="pointer-events-none absolute right-0 size-5" aria-hidden />
			</span>
		</div>
	);
}

/**
 * Quiet hours as a night: big times, and a strip of 24 hours whose two ends can be dragged. The
 * strip is a shortcut for touch; the two selects do the same with the keyboard.
 */
export function QuietHours({
	start,
	end,
	onSave,
}: {
	start: number | null;
	end: number | null;
	onSave: (start: number | null, end: number | null) => void;
}) {
	const t = useTranslations('settings.notifications.quiet');
	const saved: Range | null = start === null || end === null ? null : { start, end };
	const [dragged, setDragged] = useState<Range | null>(null);
	const grip = useRef<keyof Range | null>(null);
	const range = dragged ?? saved;

	function hourAt(event: PointerEvent<HTMLElement>): number {
		const box = event.currentTarget.getBoundingClientRect();
		const cell = Math.floor(((event.clientX - box.left) / box.width) * 24);
		return (FIRST_HOUR + Math.max(0, Math.min(23, cell))) % 24;
	}

	function drag(event: PointerEvent<HTMLElement>): void {
		if (!range || !grip.current) return;
		const hour = hourAt(event);
		// The end is the first hour that is loud again, so the last quiet cell is the one before it.
		const next =
			grip.current === 'start' ? { ...range, start: hour } : { ...range, end: (hour + 1) % 24 };
		if (next.start === next.end || (next.start === range.start && next.end === range.end)) return;
		haptic('selection');
		setDragged(next);
	}

	function grab(event: PointerEvent<HTMLElement>): void {
		if (!saved) return;
		const hour = hourAt(event);
		const toStart = Math.min(distance(hour, saved.start), distance(saved.start, hour));
		const lastQuiet = (saved.end + 23) % 24;
		const toEnd = Math.min(distance(hour, lastQuiet), distance(lastQuiet, hour));
		grip.current = toStart <= toEnd ? 'start' : 'end';
		event.currentTarget.setPointerCapture(event.pointerId);
		drag(event);
	}

	function release(commit: boolean): void {
		if (!grip.current) return;
		grip.current = null;
		if (commit && dragged) onSave(dragged.start, dragged.end);
		setDragged(null);
	}

	return (
		<section aria-label={t('title')} className="flex flex-col gap-2">
			<div className="flex flex-col gap-4 rounded-4xl bg-[#17181a] p-5 text-white dark:bg-secondary">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2>{t('title')}</h2>
					<Switch
						checked={saved !== null}
						aria-label={t('title')}
						aria-describedby={saved ? 'notification-quiet-hint' : undefined}
						className="[--switch-track:rgb(255_255_255/0.3)] data-[checked]:[--switch-track:var(--yellow)] [&_[data-checked]]:bg-[#17181a]"
						onCheckedChange={(next) =>
							next ? onSave(DEFAULT_START, DEFAULT_END) : onSave(null, null)
						}
					/>
				</div>
				{range && (
					<>
						<div className="@container flex flex-wrap gap-x-10 gap-y-2">
							<HourSelect
								title={t('from')}
								ariaLabel={t('fromAria')}
								value={range.start}
								onChange={(hour) => onSave(hour, range.end)}
							/>
							<HourSelect
								title={t('to')}
								ariaLabel={t('toAria')}
								value={range.end}
								onChange={(hour) => onSave(range.start, hour)}
							/>
						</div>
						<div
							aria-hidden
							className="flex h-16 cursor-ew-resize touch-none items-end gap-[3px]"
							onPointerDown={grab}
							onPointerMove={drag}
							onPointerUp={() => release(true)}
							onPointerCancel={() => release(false)}
						>
							{HOURS.map((offset) => {
								const hour = (FIRST_HOUR + offset) % 24;
								const quiet = distance(range.start, hour) < distance(range.start, range.end);
								return (
									<span
										key={hour}
										data-quiet={quiet || undefined}
										className="h-5 flex-1 rounded-full bg-white/20 transition-[height,background-color] duration-200 ease-[cubic-bezier(0.25,1.5,0.5,1)] data-quiet:h-14 data-quiet:bg-yellow motion-reduce:transition-none"
									/>
								);
							})}
						</div>
					</>
				)}
			</div>
			{saved && (
				<p id="notification-quiet-hint" className="px-1 text-xs text-muted-foreground">
					{t('hint')}
				</p>
			)}
		</section>
	);
}
