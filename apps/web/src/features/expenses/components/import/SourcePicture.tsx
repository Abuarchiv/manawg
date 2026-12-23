import { ThingPhoto } from '@/components/ui/thing';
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

/** What comes out of a source: a sheet with a table, or the photo of a receipt. */
export function SourcePicture({
	source,
	height,
	className,
}: {
	source: ImportSourceKind;
	height: number;
	className?: string;
}) {
	if (source === 'ocr_screenshot')
		return <ThingPhoto thing="receipt" box={height} className={cn('rotate-6', className)} />;
	return (
		<svg
			viewBox="0 0 32 40"
			aria-hidden="true"
			className={cn(
				'shrink-0 -rotate-6 text-[#17181a] drop-shadow-[0_3px_6px_rgb(0_0_0/0.18)]',
				className,
			)}
			style={{ height, width: height * 0.8 }}
		>
			<path d="M4 0h17l11 11v25a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z" fill="#fff" />
			<path d="M21 0l11 11h-8a3 3 0 0 1-3-3z" fill="currentColor" opacity="0.18" />
			<path
				d="M6 17h20M6 23h20M6 29h20M13 17v16M6 33h20"
				fill="none"
				stroke="currentColor"
				strokeOpacity="0.42"
				strokeWidth="1.5"
				strokeLinecap="round"
			/>
		</svg>
	);
}
