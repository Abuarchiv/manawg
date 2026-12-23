'use client';

import { Check } from 'lucide-react';
import { useRef } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';

/** Share of the way after which letting go counts as handed over. */
const ARRIVED = 0.8;

/** Widths along the track: its padding, a face, the gap beside the face, the coins. */
const PAD = 8;
const FACE = 56;
const GAP = 4;
const COINS = 52;
const START = PAD + FACE + GAP;
/** Everything of the track that is not way: both ends and the coins themselves. */
const FIXED = 2 * START + COINS;

/**
 * The money on its way from one person to the other: drag the coins across to record the payment.
 * A shortcut for the button at the end of the sheet, so assistive technology skips it.
 */
export function PayTrack({
	from,
	to,
	hint,
	disabled,
	saving,
	done,
	onArrive,
}: {
	from: string;
	to: string;
	hint: string;
	disabled: boolean;
	saving: boolean;
	done: boolean;
	onArrive: () => void;
}) {
	const trackRef = useRef<HTMLDivElement>(null);
	const startX = useRef<number | null>(null);

	/** `share` of the way; without one the style sheet decides (start, or arrived once saved). */
	function place(share: number | null) {
		const track = trackRef.current;
		if (!track) return;
		if (share === null) track.style.removeProperty('--way');
		else track.style.setProperty('--way', String(share));
		track.dataset.dragging = String(share !== null);
	}

	function shareAt(clientX: number): number {
		const way = Math.max(1, (trackRef.current?.offsetWidth ?? 0) - FIXED);
		return Math.min(1, Math.max(0, (clientX - (startX.current ?? clientX)) / way));
	}

	return (
		<div
			ref={trackRef}
			aria-hidden
			data-base-ui-swipe-ignore="x"
			className={cn(
				'group/track relative flex h-[72px] w-full shrink-0 items-center justify-between overflow-hidden rounded-full bg-white/55 p-[8px] select-none dark:bg-white/10',
				done || saving ? '[--way:1]' : '[--way:0]',
			)}
		>
			<span
				className="absolute inset-y-0 left-0 rounded-full bg-white opacity-[min(1,calc(var(--way)*8))] transition-[width,opacity] duration-350 ease-out group-data-[dragging=true]/track:duration-0 dark:bg-white/20"
				style={{
					width: `calc(${START + COINS / 2}px + var(--way) * (100% - ${START + COINS / 2}px))`,
				}}
			/>
			<MemberAvatar name={from} size={FACE} className="relative" />
			<span
				// Gone before the coins cover it. The room is fixed, so very large text is capped.
				className="relative line-clamp-3 min-w-0 flex-1 pr-2 text-center text-[min(0.9375rem,18px)] leading-tight font-semibold text-balance opacity-[calc(1-var(--way)*6)] [overflow-wrap:anywhere] max-[350px]:text-[min(0.8125rem,14px)]"
				style={{ paddingLeft: GAP + COINS + 4 }}
			>
				{hint}
			</span>
			<span className="relative">
				<MemberAvatar name={to} size={FACE} />
				{done && (
					<span className="absolute inset-0 flex items-center justify-center rounded-full bg-primary text-primary-foreground duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] animate-in zoom-in-50">
						<Check strokeWidth={3} className="size-7" />
					</span>
				)}
			</span>
			<span
				className={cn(
					'absolute inset-y-0 flex touch-none items-center justify-center transition-[left,opacity] duration-350 ease-[cubic-bezier(0.3,1.2,0.5,1)] group-data-[dragging=true]/track:duration-0',
					disabled ? 'cursor-default' : 'cursor-grab active:cursor-grabbing',
					done && 'opacity-0',
				)}
				style={{ width: COINS, left: `calc(${START}px + var(--way) * (100% - ${FIXED}px))` }}
				onPointerDown={(event) => {
					if (disabled || !event.isPrimary) return;
					startX.current = event.clientX;
					event.currentTarget.setPointerCapture(event.pointerId);
					place(0);
				}}
				onPointerMove={(event) => {
					if (startX.current !== null) place(shareAt(event.clientX));
				}}
				onPointerUp={(event) => {
					if (startX.current === null) return;
					const arrived = shareAt(event.clientX) >= ARRIVED;
					startX.current = null;
					place(null);
					if (!arrived) return;
					haptic('medium');
					onArrive();
				}}
				onPointerCancel={() => {
					startX.current = null;
					place(null);
				}}
			>
				<ThingPhoto thing="coins" box={COINS} />
			</span>
		</div>
	);
}
