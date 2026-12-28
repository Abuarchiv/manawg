'use client';

import { type ComponentProps, useId } from 'react';
import geometry from '@/shared/lib/brand-mark.json';
import { cn } from '@/shared/lib/cn';
import styles from './brand-mark.module.css';

interface LogoMarkProps extends ComponentProps<'svg'> {
	size?: number;
	tile?: boolean;
	tileFill?: string;
	markFill?: string;
	radius?: ComponentProps<'svg'>['radius'];
	loading?: boolean;
	grow?: boolean;
	/** White glass, every drop with its own light, as on the app icon. Only for the mark on brand green. */
	glass?: boolean;
}

/** Brand green shining through white glass, as in `AppIcon.icon`: down a drop, and around a spot. */
const DROP_LIGHT = [
	[0.3, '#ffffff'],
	[0.5, '#f2fcf6'],
	[0.7, '#cef4de'],
	[0.87, '#aaebc6'],
	[1, '#97e6b9'],
] as const;
const ARM_LIGHT = [
	[0, 1],
	[0.25, 0.78],
	[0.5, 0.38],
	[0.75, 0.1],
	[1, 0],
] as const;

/** The box of each drop beside the body. */
const DROPS = [
	{ x: 297, y: 121, width: 119, height: 112 },
	{ x: 0, y: 196, width: 86, height: 86 },
	{ x: 246, y: 29, width: 83, height: 82 },
	{ x: 169, y: 7, width: 51, height: 50 },
];

/** The eight-body brand mark. Unique mask IDs allow multiple marks per page. */
export function LogoMark({
	size = 40,
	tile = true,
	className,
	tileFill = 'var(--primary)',
	markFill,
	radius = 0,
	loading = false,
	grow = false,
	glass = false,
	...props
}: LogoMarkProps) {
	const id = useId().replace(/:/g, '');
	const filterId = `mana-goo-${id}`;
	const maskId = `mana-hole-${id}`;
	const lightId = `mana-light-${id}`;
	const aperture = size <= 20 ? 34 : size <= 32 ? 26 : geometry.aperture.r;
	const bodies = geometry.bodies.map((body) => (
		<circle key={body.cx} {...body} className={loading || grow ? styles.body : undefined} />
	));
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={size}
			height={tile ? size : (size * geometry.height) / geometry.width}
			viewBox={tile ? '0 0 512 512' : '0 0 416 346'}
			role="img"
			aria-label="ManaWG"
			data-brand-mark="organism"
			className={cn('shrink-0', loading && styles.loading, grow && styles.grow, className)}
			{...props}
		>
			<defs>
				<filter id={filterId} x="-12%" y="-12%" width="124%" height="124%">
					<feGaussianBlur stdDeviation={geometry.blur} />
					<feColorMatrix type="matrix" values={geometry.matrix} />
				</filter>
				<mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="416" height="346">
					<g filter={`url(#${filterId})`} fill="white">
						{bodies}
					</g>
					<circle cx={geometry.aperture.cx} cy={geometry.aperture.cy} r={aperture} fill="black" />
				</mask>
				{glass && (
					<>
						<linearGradient id={lightId} x2="0" y2="1">
							{DROP_LIGHT.map(([offset, color]) => (
								<stop key={offset} offset={offset} stopColor={color} />
							))}
						</linearGradient>
						{/* The upper left drop has grown into the body, so its light is a spot of its own. */}
						<radialGradient
							id={`${lightId}-arm`}
							gradientUnits="userSpaceOnUse"
							cx="0"
							cy="0"
							r="1"
							gradientTransform="translate(62 164) scale(58 56)"
						>
							{ARM_LIGHT.map(([offset, opacity]) => (
								<stop key={offset} offset={offset} stopColor="#97e6b9" stopOpacity={opacity} />
							))}
						</radialGradient>
					</>
				)}
			</defs>
			{tile && <rect width="512" height="512" rx={radius} fill={tileFill} />}
			<g transform={tile ? 'translate(97.28 123.98) scale(0.763077)' : undefined}>
				{glass ? (
					<g mask={`url(#${maskId})`}>
						<rect width="416" height="346" fill="#ffffff" />
						<g className={grow ? styles.light : undefined}>
							<rect y="53" width="332" height="287" fill={`url(#${lightId})`} />
							<rect y="53" width="124" height="143" fill={`url(#${lightId}-arm)`} />
							{DROPS.map((drop) => (
								<rect key={drop.x} {...drop} fill={`url(#${lightId})`} />
							))}
						</g>
					</g>
				) : (
					<rect
						width="416"
						height="346"
						fill={markFill ?? (tile ? 'var(--primary-foreground)' : 'currentColor')}
						mask={`url(#${maskId})`}
					/>
				)}
			</g>
		</svg>
	);
}
