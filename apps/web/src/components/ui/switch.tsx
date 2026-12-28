'use client';

import { Switch as SwitchPrimitive } from '@base-ui/react/switch';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { cn } from '@/shared/lib/cn';

/** A quick tap is over before the glass shows, so every toggle lifts the thumb for this long. */
const LIFT_MS = 320;

// Figma "iOS 26 Toggle (Liquid Glass)", pressed variants; its green is swapped for --primary.
const DEEP = 'color-mix(in oklch, var(--primary), black 55%)';
const RIM_ON = [
	`inset 0.5px 0.5px 0 color-mix(in oklch, ${DEEP} 30%, transparent)`,
	'inset -1px -1px 0 #fff',
	'inset -2px 4px 4px rgba(0,0,0,0.08)',
	'inset -1px 1.5px 0.5px var(--primary)',
	'inset -1.5px -2px 0.5px var(--primary)',
	'inset -1.75px -2.75px 1px color-mix(in oklch, var(--primary), white 45%)',
].join(', ');
const RIM_OFF = [
	`inset 0.5px 0.5px 0 color-mix(in oklch, ${DEEP} 60%, transparent)`,
	'inset -1.5px -1.5px 0 #fff',
	'inset -2px 4px 4px rgba(0,0,0,0.08)',
	'inset -3px 2.5px 0.5px var(--input)',
	'inset -3px -2.5px 0.5px var(--input)',
].join(', ');
const REST_SHADOW = '0.5px 0.5px 2px rgba(0,0,0,0.03)';
const LIFT_SHADOW = [
	'0 0 0 1px rgba(0,0,0,0.05)',
	'0.5px 0.5px 2px rgba(0,0,0,0.03)',
	'0 2px 32px color-mix(in oklch, var(--primary) 20%, transparent)',
].join(', ');

/** Thumb box in px inside the 68 x 44 touch box, whose visible track is 30 high. */
function thumbBox(checked: boolean, lifted: boolean) {
	return lifted
		? { left: checked ? 17 : -8, top: 2.5, width: 59, height: 39 }
		: { left: checked ? 27.5 : 2.5, top: 9.5, width: 38, height: 25 };
}

/** At rest a plain knob. Lifted it turns to glass: opaque edge, the track shows through inset. */
function thumbStyle(checked: boolean, lifted: boolean): CSSProperties {
	const box = thumbBox(checked, lifted);
	if (!lifted) return { ...box, boxShadow: REST_SHADOW };
	return {
		...box,
		boxShadow: LIFT_SHADOW,
		backgroundColor: 'var(--background)',
		backgroundImage: checked
			? 'linear-gradient(180deg, transparent, color-mix(in oklch, var(--primary) 10%, transparent))'
			: undefined,
	};
}

function Glass({ checked, lifted }: { checked: boolean; lifted: boolean }) {
	const { left, top } = thumbBox(checked, lifted);
	return (
		<>
			{/* The track refracted 2.5px inward; the offset keeps it in place while the thumb moves.
			    No colour fade: it must match the real track, which switches instantly. It clears fast
			    so a dark track does not flash grey through the thumb. */}
			<span
				aria-hidden="true"
				className="absolute h-[25px] w-[63px] rounded-[12.5px] bg-(--switch-track) [transition:left_280ms,top_280ms,opacity_120ms] [transition-timing-function:inherit]"
				style={{ left: 2.5 - left, top: 9.5 - top, opacity: lifted ? 1 : 0 }}
			/>
			{/* Rim highlights sit above the refracted track. */}
			<span
				aria-hidden="true"
				className="absolute inset-0 rounded-[inherit] [transition:inherit]"
				style={{ boxShadow: lifted ? (checked ? RIM_ON : RIM_OFF) : 'none' }}
			/>
		</>
	);
}

type SwitchProps = Omit<SwitchPrimitive.Root.Props, 'className' | 'render' | 'nativeButton'> & {
	className?: string;
};

export function Switch({ className, onCheckedChange, ...props }: SwitchProps) {
	const [held, setHeld] = useState(false);
	const [gliding, setGliding] = useState(false);
	const glide = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => () => clearTimeout(glide.current), []);
	const lifted = held || gliding;
	const release = () => setHeld(false);

	return (
		<SwitchPrimitive.Root
			{...props}
			// A real <button type="button">: it never submits a form around it.
			nativeButton
			render={<button type="button" />}
			data-slot="switch"
			onPointerDown={(event) => setHeld(event.isPrimary && event.button === 0)}
			onPointerUp={release}
			onPointerLeave={release}
			onPointerCancel={release}
			onCheckedChange={(checked, details) => {
				if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
					clearTimeout(glide.current);
					setGliding(true);
					glide.current = setTimeout(() => setGliding(false), LIFT_MS);
				}
				onCheckedChange?.(checked, details);
			}}
			className={cn(
				// The focus outline follows the 30px track, not the 44px touch box around it. Sizes in px, like the thumb: a rem height would drift apart at 200 % text.
				'relative isolate inline-flex h-[44px] w-[68px] shrink-0 items-center rounded-[22px] bg-transparent outline-none before:pointer-events-none before:absolute before:inset-x-0 before:top-1/2 before:h-[30px] before:-translate-y-1/2 before:rounded-[15px] before:border-2 before:border-input before:bg-(--switch-track) before:content-[""] data-checked:before:border-transparent focus-visible:before:outline-2 focus-visible:before:outline-offset-2 focus-visible:before:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
				// The glass paints this colour too.
				'[--switch-track:var(--background)] data-checked:[--switch-track:var(--primary)]',
				className,
			)}
		>
			<SwitchPrimitive.Thumb
				data-slot="switch-thumb"
				data-pressed={lifted ? '' : undefined}
				className="pointer-events-none absolute z-10 block overflow-hidden rounded-full bg-background transition-[left,top,width,height,box-shadow,background-color] duration-[280ms] ease-[cubic-bezier(0.34,1.28,0.64,1)] data-unchecked:bg-input dark:data-checked:bg-primary-foreground"
				style={({ checked }) => thumbStyle(checked, lifted)}
				render={(thumb, { checked }) => (
					<span {...thumb}>
						<Glass checked={checked} lifted={lifted} />
					</span>
				)}
			/>
		</SwitchPrimitive.Root>
	);
}
