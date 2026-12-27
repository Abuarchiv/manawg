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
	/** White glass with a green edge, as on the app icon. Only for the mark on brand green. */
	glass?: boolean;
}

/** Width of the glass edge around the white core, in units of the 416 wide mark. */
const GLASS_EDGE = 8;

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
	const coreId = `mana-core-${id}`;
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
						<linearGradient id={`${coreId}-edge`} x2="0" y2="1">
							<stop stopColor="#f1fdf6" />
							<stop offset="1" stopColor="#6cc391" />
						</linearGradient>
						<linearGradient id={`${coreId}-fill`} x2="0" y2="1">
							<stop offset="0.3" stopColor="#ffffff" />
							<stop offset="1" stopColor="#eefaf2" />
						</linearGradient>
						{/* The merged shape, blurred again and cut higher: the same outline a little further in. */}
						<filter id={`${coreId}-inset`} x="-12%" y="-12%" width="124%" height="124%">
							<feGaussianBlur stdDeviation={geometry.blur} />
							<feColorMatrix type="matrix" values={geometry.matrix} />
							<feGaussianBlur stdDeviation={GLASS_EDGE} />
							<feColorMatrix
								type="matrix"
								values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 26 -21.4"
							/>
						</filter>
						<mask id={coreId} maskUnits="userSpaceOnUse" x="0" y="0" width="416" height="346">
							<g filter={`url(#${coreId}-inset)`} fill="white">
								{bodies}
							</g>
							<circle
								cx={geometry.aperture.cx}
								cy={geometry.aperture.cy}
								r={aperture + GLASS_EDGE}
								fill="black"
							/>
						</mask>
					</>
				)}
			</defs>
			{tile && <rect width="512" height="512" rx={radius} fill={tileFill} />}
			<g transform={tile ? 'translate(97.28 123.98) scale(0.763077)' : undefined}>
				<rect
					width="416"
					height="346"
					fill={
						glass
							? `url(#${coreId}-edge)`
							: (markFill ?? (tile ? 'var(--primary-foreground)' : 'currentColor'))
					}
					mask={`url(#${maskId})`}
				/>
				{glass && (
					<rect width="416" height="346" fill={`url(#${coreId}-fill)`} mask={`url(#${coreId})`} />
				)}
			</g>
		</svg>
	);
}
