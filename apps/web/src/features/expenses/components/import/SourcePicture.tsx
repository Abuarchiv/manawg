import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import type { ImportSourceKind } from './ImportSourcePicker';

/** Every source keeps its colour from the list to the step that asks for the file. */
export const SOURCE_GROUNDS: Record<ImportSourceKind, string> = {
	splitwise_csv: 'bg-[#c6efa6] dark:bg-leaf',
	splid_csv: 'bg-[#b3d7ff] dark:bg-sky',
	tricount_csv: 'bg-[#cdc2ff] dark:bg-lilac',
	settleup_csv: 'bg-[#ffc48a] dark:bg-sand',
	ocr_screenshot: 'bg-[#ffb3c9] dark:bg-rose',
};

const INK = '#17181a';
const YELLOW = '#ffd22e';
const CORAL = '#ff7a59';
const WOOD = '#a86b3c';

/** Printed lines on paper and, stronger, the total below them. */
function Print({ lines, total }: { lines: string; total: string }) {
	return (
		<g stroke={INK} strokeLinecap="round">
			<path d={lines} strokeWidth="2.6" strokeOpacity="0.35" />
			<path d={total} strokeWidth="3.6" />
		</g>
	);
}

/** What the name of a source says, not its logo: a bill torn in two, a pie in three, an abacus, even scales, a phone. */
const DRAWINGS: Record<ImportSourceKind, ReactNode> = {
	splitwise_csv: (
		<>
			<g transform="rotate(-6 13 25)">
				<path d="M4 4h18l-4 9 5 7-5 8 5 7-3 9-5-3-4 3-7-3z" fill="#fff" />
				<Print lines="M9 12h5M9 20h7M9 28h5" total="M9 36h7" />
			</g>
			<g transform="rotate(5 36 25)">
				<path d="M29 4h15v37l-5 3-4-3-4 3h-4l3-9-5-7 5-8-5-7z" fill="#fff" />
				<Print lines="M33 12h6M35 20h4M33 28h6" total="M35 36h4" />
			</g>
		</>
	),
	splid_csv: (
		<>
			<path d="M22 26V5A21 21 0 0 0 3.8 36.5z" fill="#fff" />
			<path d="M22 26 3.8 36.5a21 21 0 0 0 36.4 0z" fill={CORAL} />
			<path d="M26 22.5v-21a21 21 0 0 1 18.2 31.5z" fill={YELLOW} />
		</>
	),
	tricount_csv: (
		<g strokeLinecap="round">
			<path d="M5 12h38M5 24h38M5 36h38" stroke={WOOD} strokeWidth="2.4" />
			<path d="M5 4v40M43 4v40" stroke={WOOD} strokeWidth="5" />
			<g strokeWidth="6.5">
				<path d="M12.5 9.5v5M20 9.5v5M35.5 9.5v5" stroke={YELLOW} />
				<path d="M12.5 21.5v5M28 21.5v5M35.5 21.5v5" stroke={CORAL} />
				<path d="M20.5 33.5v5M28 33.5v5M35.5 33.5v5" stroke="#fff" />
			</g>
		</g>
	),
	settleup_csv: (
		<>
			<g stroke="#fff" strokeLinecap="round">
				<path d="M10 12 3.5 28M10 12l6.5 16M38 12l-6.5 16M38 12l6.5 16" strokeWidth="1.6" />
				<path d="M24 7v34M8 12h32" strokeWidth="3.6" />
				<path d="M14 43h20" strokeWidth="5" />
			</g>
			<circle cx="10" cy="22.5" r="5.5" fill={YELLOW} />
			<circle cx="38" cy="22.5" r="5.5" fill={YELLOW} />
			<path
				d="M1 27h18a9 7.5 0 0 1-18 0zM29 27h18a9 7.5 0 0 1-18 0z"
				className="fill-[#17181a] dark:fill-white"
			/>
		</>
	),
	ocr_screenshot: (
		<g transform="rotate(7 24 24)">
			<rect x="10" y="1" width="28" height="46" rx="6.5" fill={INK} />
			<rect x="13" y="4" width="22" height="40" rx="4" fill="#fff" />
			<Print lines="M17.5 12h7M17.5 19h7M17.5 26h7M30 12h.5M30 19h.5M30 26h.5" total="M18 35h12" />
		</g>
	),
};

/** The picture a source is recognised by, in its row and in the step that asks for the file. */
export function SourcePicture({
	source,
	size,
	className,
}: {
	source: ImportSourceKind;
	size: number | string;
	className?: string;
}) {
	return (
		<svg
			viewBox="0 0 48 48"
			fill="none"
			aria-hidden="true"
			className={cn('shrink-0 drop-shadow-[0_3px_5px_rgb(0_0_0/0.16)]', className)}
			style={{ width: size, height: size }}
		>
			{DRAWINGS[source]}
		</svg>
	);
}
