import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

const RADIUS = 46;
const STROKE = 6;
/** Space between two parts, in percent of the ring. */
const GAP = 1.4;

/** Ring of the month: one arc per part, in the order and colours of the legend below it. */
export function StatementRing({
	parts,
	picked,
	onPick,
	children,
}: {
	/** Parts of the whole in cents with their colour; empty draws a quiet full ring. */
	parts: { cents: number; tone: string }[];
	/** Index of the part that stands out; -1 for none. */
	picked: number;
	onPick: (index: number) => void;
	children: ReactNode;
}) {
	const total = parts.reduce((sum, part) => sum + part.cents, 0);
	let start = 0;
	const arcs = parts.map(({ cents, tone }) => {
		const length = (cents / total) * 100;
		const arc = {
			start,
			// A tiny part stays visible as a dot between its two gaps.
			length: parts.length === 1 ? length : Math.max(length - GAP, 0.4),
			tone,
		};
		start += length;
		return arc;
	});
	return (
		<div className="relative mx-auto aspect-square w-full max-w-62">
			<svg
				viewBox="0 0 100 100"
				aria-hidden="true"
				className="size-full -rotate-90 overflow-visible"
			>
				{arcs.length === 0 && (
					<circle
						cx="50"
						cy="50"
						r={RADIUS}
						fill="none"
						strokeWidth={STROKE}
						className="stroke-secondary"
					/>
				)}
				{arcs.map((arc, index) => {
					const line = {
						cx: 50,
						cy: 50,
						r: RADIUS,
						fill: 'none',
						pathLength: 100,
						strokeDasharray: `${arc.length} 100`,
						strokeDashoffset: -arc.start - (arcs.length === 1 ? 0 : GAP / 2),
					};
					return (
						<g key={arc.start} className={cn('duration-500 animate-in fade-in-0', arc.tone)}>
							<circle
								{...line}
								stroke="currentColor"
								className={cn(
									'transition-[stroke-width,opacity] duration-200 ease-out',
									picked >= 0 && picked !== index && 'opacity-25',
								)}
								style={{ strokeWidth: picked === index ? STROKE + 2.5 : STROKE }}
							/>
							{/* biome-ignore lint/a11y/noStaticElementInteractions: a wide target for the finger; the legend below has a button for every part. */}
							<circle
								{...line}
								stroke="transparent"
								strokeWidth={STROKE * 3}
								pointerEvents="stroke"
								onClick={() => onPick(index)}
							/>
						</g>
					);
				})}
			</svg>
			<div className="pointer-events-none absolute inset-[13%] flex flex-col items-center justify-center text-center">
				{children}
			</div>
		</div>
	);
}
