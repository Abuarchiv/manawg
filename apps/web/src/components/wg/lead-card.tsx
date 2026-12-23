import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/** The head of a page: words on the left, one large photo in the same place on the right, no box around them. */
export const LEAD_CARD = '@container relative isolate flex min-h-38 min-w-0 shrink-0 flex-col';
/** The head turns yellow the moment its thing is done; the colour reaches past the words. */
export const LEAD_DONE = 'rounded-lg bg-yellow text-on-yellow shadow-[0_0_0_0.75rem_var(--yellow)]';
/** Width of the words; doubled text gets the whole width. */
export const LEAD_WORDS = 'w-[58%] @max-[14rem]:w-full';
export const LEAD_TITLE = 'text-[1.75rem] leading-[1.1] font-cut break-words hyphens-auto';
/** Optical size of the photo in it. */
export const LEAD_BOX = 148;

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
			className="absolute inset-y-0 right-0 -z-10 flex w-[42%] items-center justify-center @max-[14rem]:hidden [&_img]:max-w-full"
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
