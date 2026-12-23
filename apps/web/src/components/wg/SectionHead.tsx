import Link from 'next/link';
import type { ReactNode } from 'react';

/** Heading of a page section with an optional link to everything behind it. */
export function SectionHead({
	id,
	children,
	href,
	action,
}: {
	id?: string;
	children: ReactNode;
	href?: string;
	action?: ReactNode;
}) {
	return (
		<div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
			<h2
				id={id}
				tabIndex={-1}
				className="min-w-0 hyphens-auto outline-none [overflow-wrap:anywhere] [-webkit-hyphenate-limit-before:5] [hyphenate-limit-chars:11_5_4]"
			>
				{children}
			</h2>
			{href && action && (
				<Link
					href={href}
					className="relative shrink-0 rounded-full text-sm font-semibold text-muted-foreground outline-none after:absolute after:top-1/2 after:left-1/2 after:h-[44px] after:w-full after:min-w-[44px] after:-translate-1/2 after:content-[''] focus-visible:ring-3 focus-visible:ring-ring active:text-foreground"
				>
					{action}
				</Link>
			)}
		</div>
	);
}
