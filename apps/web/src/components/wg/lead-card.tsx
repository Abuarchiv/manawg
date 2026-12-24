import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { memberTint } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/** The head of a page: words on the left, one large photo in the same place on the right, no box around them. */
export const LEAD_CARD = '@container relative isolate flex min-h-38 min-w-0 shrink-0 flex-col';
/** Width of the words; doubled text gets the whole width. */
export const LEAD_WORDS = 'w-[58%] @max-[14rem]:w-full';
export const LEAD_TITLE = 'text-[1.75rem] leading-[1.1] font-cut break-words hyphens-auto';
/** Optical size of the photo in it. */
export const LEAD_BOX = 148;

/** Place of the photo. In a `PersonPanel` the thing is larger and looks out over the top edge. */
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
			className="absolute inset-y-0 right-0 -z-10 flex w-[42%] items-center justify-center @max-[14rem]:hidden [&_img]:max-w-full in-data-person-panel:-top-6 in-data-person-panel:-right-2 in-data-person-panel:[&_img]:scale-[1.16]"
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

/**
 * The one large surface of a page, in the colour of the person it is about; green the moment it is
 * done, grey while it is nobody's. Its colors are the same in both themes.
 */
export function PersonPanel({
	name,
	done = false,
	className,
	children,
}: {
	name: string | null;
	done?: boolean;
	className?: string | undefined;
	children: ReactNode;
}) {
	return (
		<div
			data-person-panel
			className={cn(
				'min-w-0 rounded-3xl px-5 py-3 transition-[background-color] duration-300',
				done
					? 'text-on-brand [--foreground:var(--on-brand)] [--muted-foreground:#ffffffd9] [--primary-foreground:#0a6938] [--primary:#fff]'
					: name &&
							'text-[#17181a] **:data-face:ring-2 **:data-face:ring-white/80 [--foreground:#17181a] [--muted-foreground:#17181ac7] [--primary-foreground:#fff] [--primary:#17181a]',
				!name && !done && 'bg-secondary',
				className,
			)}
			style={
				done
					? { backgroundColor: 'var(--brand)' }
					: name
						? { backgroundColor: memberTint(name).backgroundColor }
						: undefined
			}
		>
			{children}
		</div>
	);
}
