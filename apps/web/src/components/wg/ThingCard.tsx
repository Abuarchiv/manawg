import Link from 'next/link';
import type { ReactNode } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';

/** Cards side by side, three across a phone like the tiles of the shopping list. */
export const CARD_ROW =
	'-mx-5 flex snap-x snap-proximity scroll-px-5 gap-2 overflow-x-auto px-5 [scrollbar-width:none]';
export const CARD_WIDTH = 'w-[max(5.5rem,calc((100%-1rem)/3))] shrink-0 snap-start';
export const CARD_PICTURE = 'aspect-square w-full rounded-2xl';

/** A thing to open: its photo on a light ground, below it in words what it is. */
export function ThingCard({
	href,
	picture,
	person,
	title,
	children,
}: {
	href: string;
	picture: ReactNode;
	/** Whose it is, as a small face on the corner of the picture. */
	person?: string | null | undefined;
	title: string;
	/** One quiet line below the title. */
	children?: ReactNode;
}) {
	return (
		<li className={CARD_WIDTH}>
			<Link
				href={href}
				className="flex flex-col rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.96]"
			>
				<span
					aria-hidden
					className={cn(CARD_PICTURE, 'relative flex items-center justify-center bg-secondary')}
				>
					{picture}
					{person && <MemberAvatar name={person} size={20} className="absolute right-2 bottom-2" />}
				</span>
				<span className="mt-1.5 line-clamp-2 text-sm leading-tight font-semibold break-words hyphens-auto">
					{title}
				</span>
				<span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground empty:hidden">
					{children}
				</span>
			</Link>
		</li>
	);
}
