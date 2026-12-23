'use client';

import { useTranslations } from 'next-intl';
import { type PointerEvent, type ReactNode, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';

/** Share of the way after which letting go counts as handed over. */
const ARRIVED = 0.8;
/** Shorter moves are a tap. */
const SLOP_PX = 10;
/** Each end of the button: the coins on the left, the face on the right. */
const END_PX = 64;

export type PayState = 'checking' | 'ready' | 'saving' | 'done';

/**
 * Main button of the payment sheet: a tap records the payment, and so does dragging the coins over
 * to the person who gets them. The coins wait on the way until the server has confirmed the payment
 * and go back when it did not.
 */
export function PayButton({
	to,
	state,
	onPay,
	children,
}: {
	/** Who gets the money. */
	to: string;
	state: PayState;
	onPay: () => void;
	children: ReactNode;
}) {
	const t = useTranslations('expenses-debts.review');
	const buttonRef = useRef<HTMLButtonElement>(null);
	const coinsRef = useRef<HTMLSpanElement>(null);
	const start = useRef<{ x: number; y: number } | null>(null);
	/** The click that ends a drag with the mouse is not a tap. */
	const dragged = useRef(false);
	const onYellow = state === 'saving' || state === 'done';

	/** `share` of the way under the finger; null hands the coins back to the style sheet. */
	function place(share: number | null) {
		const button = buttonRef.current;
		if (!button) return;
		button.toggleAttribute('data-dragging', share !== null);
		button.toggleAttribute('data-armed', share !== null && share >= ARRIVED);
		if (share === null) button.style.removeProperty('--way');
		else button.style.setProperty('--way', String(share));
	}

	function move(event: PointerEvent) {
		const button = buttonRef.current;
		if (!start.current || !button) return;
		const dx = event.clientX - start.current.x;
		const dragging = button.hasAttribute('data-dragging');
		if (!dragging && Math.hypot(dx, event.clientY - start.current.y) < SLOP_PX) return;
		const share = Math.min(1, Math.max(0, dx / (button.offsetWidth - END_PX)));
		if (share >= ARRIVED !== button.hasAttribute('data-armed')) haptic('selection');
		place(share);
	}

	function end(commit: boolean) {
		const button = buttonRef.current;
		start.current = null;
		// Without a drag the click that follows records the payment.
		if (!button?.hasAttribute('data-dragging')) return;
		const arrived = button.hasAttribute('data-armed');
		dragged.current = true;
		place(null);
		if (commit && arrived) onPay();
	}

	return (
		<Button
			ref={buttonRef}
			disabled={state !== 'ready'}
			focusableWhenDisabled
			aria-busy={state === 'checking' || state === 'saving'}
			onClick={(event) => {
				const byKeyboard = event.detail === 0;
				if (byKeyboard || !dragged.current) onPay();
			}}
			// On the button, not on the coins: Safari never tells the content of a button about a pointer.
			onPointerDown={(event) => {
				dragged.current = false;
				// Hidden next to very large text, the coins have no edge and nothing can be dragged.
				const onCoins = event.clientX < (coinsRef.current?.getBoundingClientRect().right ?? 0);
				if (state !== 'ready' || !event.isPrimary || !onCoins) return;
				start.current = { x: event.clientX, y: event.clientY };
				event.currentTarget.setPointerCapture(event.pointerId);
			}}
			onPointerMove={move}
			onPointerUp={() => end(true)}
			onPointerCancel={() => end(false)}
			data-base-ui-swipe-ignore="x"
			className={cn(
				// A pill at 64 px. Very large text makes it taller, and full rounding would cut the words off.
				'group/pay @container min-h-16 w-full touch-none overflow-hidden rounded-[33px] p-2 text-base leading-tight aria-disabled:pointer-events-none max-[350px]:text-[0.875rem] max-[350px]:tracking-tight',
				state === 'checking' && 'bg-muted text-muted-foreground dark:bg-accent',
				// A finger that drags does not press.
				'data-dragging:scale-100! data-dragging:bg-primary!',
				state === 'saving' ? '[--way:0.7]' : '[--way:0]',
				// Yellow itself once it is covered, so no dark line is left at the edge.
				state === 'done' && 'bg-yellow delay-240 [--way:1]',
			)}
		>
			<span
				aria-hidden
				className="absolute inset-y-0 left-0 w-[calc(64px+var(--way)*(100%-64px))] rounded-[inherit] bg-yellow opacity-[min(1,calc(var(--way)*8))] transition-[width,opacity] duration-240 ease-out group-data-dragging/pay:duration-0 @max-[12rem]:w-full"
			/>
			<span
				key={onYellow ? state : 'idle'}
				className={cn(
					'relative flex min-w-0 flex-1 items-center justify-center gap-2 text-balance whitespace-pre-line transition-opacity duration-240 animate-in fade-in-0 group-data-dragging/pay:duration-0',
					onYellow ? 'text-on-yellow' : 'opacity-[calc(1-var(--way)*6)]',
					// While the coins wait in front of the face, the words take their place.
					state === 'saving'
						? '@min-[12rem]:pr-14'
						: '@min-[12rem]:pl-14 max-[350px]:@min-[12rem]:pl-12',
				)}
			>
				{(state === 'checking' || state === 'saving') && <Spinner aria-hidden />}
				{children}
			</span>
			{/* Beside the coins once they have come far enough; the button keeps its name. */}
			<span
				aria-hidden
				className="absolute inset-y-0 left-0 flex w-[calc(0.8*(100%-64px))] items-center justify-center pr-1 pl-4 text-balance text-on-yellow opacity-0 transition-opacity duration-150 group-data-armed/pay:opacity-100"
			>
				{t('letGo')}
			</span>
			<span className="relative shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.3,1.6,0.5,1)] group-data-armed/pay:scale-110 @max-[12rem]:hidden">
				<MemberAvatar name={to} size={48} />
				{state === 'done' && (
					<span className="absolute inset-0 flex items-center justify-center rounded-full bg-on-yellow text-yellow delay-240 duration-200 fill-mode-backwards animate-in fade-in-0 zoom-in-50">
						<CheckIcon aria-hidden strokeWidth={3} className="size-6" />
					</span>
				)}
			</span>
			<span
				ref={coinsRef}
				className={cn(
					'absolute inset-y-0 left-[calc(var(--way)*(100%-64px))] flex w-16 items-center justify-center transition-[left,translate,opacity] duration-240 ease-out group-data-dragging/pay:duration-0 @max-[12rem]:hidden',
					state === 'checking' && '-translate-x-full opacity-0',
					state === 'done' && 'opacity-0 [transition-delay:0ms,0ms,240ms]',
				)}
			>
				<ThingPhoto thing="coins" box={54} />
			</span>
		</Button>
	);
}
