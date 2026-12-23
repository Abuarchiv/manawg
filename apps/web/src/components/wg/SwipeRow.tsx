'use client';

import type { LucideIcon } from 'lucide-react';
import { type PointerEvent, type ReactNode, useEffect, useRef } from 'react';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';

/** Distance at which letting go triggers the action. */
const ARM_PX = 72;
/** Behind that point the row gives way only a little more, so the hand feels the threshold. */
const GIVE_PX = 56;
const MOVE_SLOP_PX = 10;
/** iOS Safari owns swipes that start at the screen edge (back). */
const EDGE_PX = 20;
const LEAVE_MS = 200;
/** A row that is still here after leaving (dialog, error, offline) comes back. */
const RETURN_MS = 700;
const CLICK_SWALLOW_MS = 400;

export interface SwipeAction {
	icon: LucideIcon;
	/** Shown on the coloured ground while swiping; the row needs a visible control for the same action. */
	label: string;
	onCommit: () => void;
	/** The row slides out because the action takes it off the list. */
	leaves?: boolean;
}

/**
 * List row with messenger swipes: `right` for the main action on yellow ground, `left` for a second
 * one. Touch and pen only, and only a shortcut: every action also has its button in the row or its
 * sheet. The row moves through its style, so a drag does not re-render the list.
 */
export function SwipeRow({
	right,
	left,
	children,
	className,
}: {
	right?: SwipeAction | undefined;
	left?: SwipeAction | undefined;
	children: ReactNode;
	className?: string;
}) {
	const front = useRef<HTMLDivElement>(null);
	const grounds = useRef<HTMLDivElement>(null);
	const drag = useRef<{ id: number; x: number; y: number; swiping: boolean; dx: number } | null>(
		null,
	);
	const swallowUntil = useRef(0);
	const timer = useRef<number | undefined>(undefined);
	useEffect(() => () => window.clearTimeout(timer.current), []);

	/** Follows the finger up to the threshold, then brakes. */
	const braked = (dx: number) => {
		const beyond = Math.abs(dx) - ARM_PX;
		return beyond <= 0
			? dx
			: Math.sign(dx) * (ARM_PX + (GIVE_PX * beyond) / (beyond + GIVE_PX * 2));
	};

	function move(dx: number, transition = 'none') {
		if (front.current) {
			front.current.style.borderRadius = dx ? '1.25rem' : '';
			front.current.style.transition = transition;
			front.current.style.transform = dx ? `translateX(${dx}px)` : '';
		}
		const ground = grounds.current;
		if (!ground) return;
		ground.style.visibility = dx ? 'visible' : 'hidden';
		ground.dataset.side = dx > 0 ? 'right' : 'left';
		ground.toggleAttribute('data-armed', Math.abs(dx) >= ARM_PX);
	}

	function settle() {
		move(0, 'transform 320ms cubic-bezier(0.25, 1.25, 0.5, 1)');
	}

	function end(event: PointerEvent, commit: boolean) {
		const current = drag.current;
		if (!current || current.id !== event.pointerId) return;
		drag.current = null;
		if (!current.swiping) return;
		swallowUntil.current = performance.now() + CLICK_SWALLOW_MS;
		const action = current.dx > 0 ? right : left;
		if (!commit || !action || Math.abs(current.dx) < ARM_PX) return settle();
		if (action.leaves && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			const width = front.current?.offsetWidth ?? 0;
			move(Math.sign(current.dx) * width, `transform ${LEAVE_MS}ms ease-out`);
			timer.current = window.setTimeout(settle, RETURN_MS);
		} else settle();
		action.onCommit();
	}

	const ground = (action: SwipeAction | undefined, side: 'right' | 'left') => {
		if (!action) return null;
		const Icon = action.icon;
		return (
			<div
				className={cn(
					'absolute inset-0 hidden items-center px-5 transition-colors duration-150',
					side === 'right'
						? 'bg-gold text-on-yellow group-data-[side=right]/swipe:flex group-data-armed/swipe:bg-yellow dark:text-foreground dark:group-data-armed/swipe:text-on-yellow'
						: 'justify-end bg-secondary group-data-[side=left]/swipe:flex group-data-armed/swipe:bg-[#17181a] group-data-armed/swipe:text-white dark:group-data-armed/swipe:bg-white dark:group-data-armed/swipe:text-[#17181a]',
				)}
			>
				<span
					className={cn(
						'flex max-w-20 flex-col items-center gap-0.5 text-center text-xs leading-tight font-semibold hyphens-auto transition-transform duration-200 ease-[cubic-bezier(0.25,1.6,0.5,1)] group-data-armed/swipe:scale-110',
						side === 'right' ? 'origin-left' : 'origin-right',
					)}
				>
					<Icon className="size-6" strokeWidth={2.4} />
					{action.label}
				</span>
			</div>
		);
	};

	return (
		<div
			className={cn('relative touch-pan-y overflow-hidden', className)}
			onPointerDown={(event) => {
				if (event.pointerType === 'mouse' || !event.isPrimary || event.clientX < EDGE_PX) return;
				// React bubbles events out of portals: a sheet opened from the row is not the row.
				if (!event.currentTarget.contains(event.target as Node)) return;
				drag.current = {
					id: event.pointerId,
					x: event.clientX,
					y: event.clientY,
					swiping: false,
					dx: 0,
				};
			}}
			onPointerMove={(event) => {
				const current = drag.current;
				if (!current || current.id !== event.pointerId) return;
				const dx = event.clientX - current.x;
				const dy = event.clientY - current.y;
				if (!current.swiping) {
					if (Math.abs(dx) < MOVE_SLOP_PX && Math.abs(dy) < MOVE_SLOP_PX) return;
					if (Math.abs(dx) < Math.abs(dy) * 1.5 || !(dx > 0 ? right : left)) {
						drag.current = null;
						return;
					}
					current.swiping = true;
					event.currentTarget.setPointerCapture(event.pointerId);
				}
				const allowed = (dx > 0 ? right : left) ? dx : 0;
				if (Math.abs(allowed) >= ARM_PX !== Math.abs(current.dx) >= ARM_PX) haptic('selection');
				current.dx = allowed;
				move(braked(allowed));
			}}
			onPointerUp={(event) => end(event, true)}
			onPointerCancel={(event) => end(event, false)}
			onClickCapture={(event) => {
				if (performance.now() > swallowUntil.current) return;
				event.preventDefault();
				event.stopPropagation();
			}}
		>
			<div
				ref={grounds}
				aria-hidden
				className="group/swipe absolute inset-0"
				style={{ visibility: 'hidden' }}
			>
				{ground(right, 'right')}
				{ground(left, 'left')}
			</div>
			<div ref={front} className="relative bg-background">
				{children}
			</div>
		</div>
	);
}
