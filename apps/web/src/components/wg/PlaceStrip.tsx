import Link from 'next/link';
import type { ReactNode } from 'react';

/** The way to a page behind this one: its name, what is there now, and its things standing together, looking out over the top edge. */
export function PlaceStrip({
	href,
	title,
	detail,
	children,
}: {
	href: string;
	title: string;
	detail: ReactNode;
	/** Up to three photos. */
	children: ReactNode;
}) {
	return (
		<Link
			href={href}
			// Loaded ahead, so it also opens without a connection.
			prefetch
			className="@container flex min-w-0 items-center gap-4 mt-2 rounded-2xl bg-secondary py-2 pr-4 pl-4 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
		>
			<span className="flex min-w-0 flex-1 flex-col gap-0.5">
				<span className="text-body font-semibold break-words hyphens-auto">{title}</span>
				<span className="line-clamp-3 text-meta text-muted-foreground">{detail}</span>
			</span>
			<span
				aria-hidden
				className="-mt-4 flex h-14 shrink-0 items-end @max-[14rem]:hidden @max-[18rem]:[&>*:nth-child(3)]:hidden [&>*+*]:-ml-2"
			>
				{children}
			</span>
		</Link>
	);
}
