import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/** Every large card has this frame: words on the left, one photo in the same place on the right. */
export const LEAD_CARD =
	'@container relative isolate flex min-h-38 min-w-0 shrink-0 flex-col overflow-hidden rounded-2xl p-[min(1.25rem,6cqw)]';
/** Width of the words; doubled text gets the whole card. */
export const LEAD_WORDS = 'w-[58%] @max-[14rem]:w-full';
export const LEAD_TITLE = 'text-2xl leading-[1.15] font-cut break-words hyphens-auto';
/** Optical size of the photo in it. */
export const LEAD_BOX = 116;

/** Place of the photo; it never runs over the edge. */
export function LeadPhoto({
	thing,
	className,
	children,
}: {
	/** Without one, the children are the picture. */
	thing?: Thing;
	className?: string;
	children?: ReactNode;
}) {
	return (
		<span
			aria-hidden
			className="absolute inset-y-0 right-0 -z-10 flex w-[42%] items-center justify-center pr-2 @max-[14rem]:hidden [&_img]:max-w-full"
		>
			{thing && (
				<ThingPhoto
					key={thing}
					thing={thing}
					box={LEAD_BOX}
					className={cn('thing-shadow', className)}
				/>
			)}
			{children}
		</span>
	);
}
