'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { navText } from '@/components/app/nav-text';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';

type NavIconKey = 'home' | 'plan' | 'shopping' | 'finances' | 'chat';

/** Own icons, 24 x 24: an outline, and for the active tab a filled drawing. */
const OUTLINES: Record<NavIconKey, string> = {
	home: 'M3 11Q3 9 5 7.5L10 3.5Q12 2 14 3.5L19 7.5Q21 9 21 11V18Q21 21 18 21H15V15Q15 12 12 12Q9 12 9 15V21H6Q3 21 3 18Z',
	plan: 'M8 2.5v3.5M16 2.5v3.5M6 4.5H18Q21 4.5 21 7.5V18Q21 21 18 21H6Q3 21 3 18V7.5Q3 4.5 6 4.5ZM8.5 13.3 11 15.8 15.7 10.8',
	shopping: 'M6 7h12q2 0 2.2 2l1 9q.3 3-3.1 3H5.9q-3.4 0-3.1-3l1-9Q4 7 6 7ZM8 10V6a4 4 0 0 1 8 0v4',
	finances:
		'M20 8H6a3 3 0 0 1-.7-5.9L17 2v6M3 5v12q0 4 4 4h11q3 0 3-3v-7q0-3-3-3M21 13h-4a2 2 0 1 0 0 4h4',
	chat: 'M12 3.5c5.2 0 9 3.4 9 8s-3.8 8-9 8c-1.1 0-2.2-.2-3.2-.5L4 20.8c-.5.2-.9-.3-.7-.8l1.1-3.4C3.5 15.2 3 13.4 3 11.5c0-4.6 3.8-8 9-8Z',
};
const FILLED: Record<NavIconKey, ReactNode> = {
	home: <path fill="currentColor" d={OUTLINES.home} />,
	plan: (
		<>
			<path d="M8 2.5v3M16 2.5v3" strokeWidth={2.4} />
			<path
				fill="currentColor"
				d="M6 4.5H18Q21 4.5 21 7.5V18Q21 21 18 21H6Q3 21 3 18V7.5Q3 4.5 6 4.5Z"
			/>
			<path className="stroke-(--tab-line)" strokeWidth={2.2} d="M8.3 13.1 11 15.8 15.9 10.6" />
		</>
	),
	shopping: (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M6 7h12q2 0 2.2 2l1 9q.3 3-3.1 3H5.9q-3.4 0-3.1-3l1-9Q4 7 6 7Z"
			/>
			<path d="M8 7V6a4 4 0 1 1 8 0v1" strokeWidth={2.1} />
			<path className="stroke-(--tab-line)" d="M8 10a4 4 0 0 0 8 0" />
		</>
	),
	finances: (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M19 6V3q0-2-2-1L5 3q-3 .7-3 4v11q0 4 4 4h12q4 0 4-4v-7q0-4-4-4H6q-2-.5 0-1Z"
			/>
			<path className="fill-(--tab-line)" stroke="none" d="M22 12h-4a2.5 2.5 0 0 0 0 5h4" />
			<circle cx="18" cy="14.5" r="1" fill="currentColor" stroke="none" />
		</>
	),
	chat: <path fill="currentColor" d={OUTLINES.chat} />,
};

interface NavItemProps {
	href: string;
	/** A `shell.nav.*` catalog key, or text that is already rendered. */
	label: string;
	iconKey: NavIconKey;
	/**
	 * Additional hrefs that mark this item active (parent grouping). Compared
	 * by exact path or `<prefix>/…` so `/wg/ABC/supplies` keeps Shopping
	 * active while all deep links keep resolving.
	 */
	activePrefixes?: string[];
	/** What waits behind the tab. */
	badge?: ReactNode;
}

export function NavItem({ href, label, iconKey, activePrefixes, badge }: NavItemProps) {
	const message = useMessage();
	const labelText = navText(label, message);
	const pathname = usePathname();
	const normalizedPath = pathname?.replace(/\/+$/, '') ?? '';
	const normalizedHref = new URL(href, 'https://manawg.invalid').pathname.replace(/\/+$/, '');
	const normalizedPrefixes = (activePrefixes ?? []).map((prefix) =>
		new URL(prefix, 'https://manawg.invalid').pathname.replace(/\/+$/, ''),
	);
	const prefixActive = normalizedPrefixes.some(
		(prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`),
	);
	const isCurrentPage = normalizedPath === normalizedHref;
	const isActive = isCurrentPage || prefixActive;

	return (
		<li>
			<Link
				href={href}
				// Full prefetch keeps the page payload in the router cache, so the first switch
				// does not suspend into loading.tsx (React holds a shown fallback for ~300 ms).
				prefetch
				aria-current={isActive ? (isCurrentPage ? 'page' : 'location') : undefined}
				data-bottom-nav-item
				onClick={(event) => {
					if (!isActive) haptic('light');
					// As in every app: a tap on the open tab leads back to its top.
					if (
						normalizedPath !== normalizedHref ||
						location.search ||
						event.metaKey ||
						event.ctrlKey
					)
						return;
					event.preventDefault();
					window.scrollTo({ top: 0 });
				}}
				className={cn(
					'relative flex h-[calc(var(--tab-row)-8px)] w-full flex-col items-center justify-center gap-0.5 rounded-full outline-none transition-[color,transform] duration-150 select-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-95',
					isActive ? 'text-foreground' : 'text-foreground/70',
				)}
			>
				<svg
					viewBox="0 0 24 24"
					aria-hidden="true"
					className="size-[min(1.5rem,28px)] shrink-0"
					fill="none"
					stroke="currentColor"
					strokeWidth={1.8}
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					{isActive ? FILLED[iconKey] : <path d={OUTLINES[iconKey]} />}
				</svg>
				{/* It does not grow with large text: all five have to fit side by side. */}
				<span
					className={cn(
						'text-[min(0.6875rem,2.9vw)] leading-none tracking-normal whitespace-nowrap',
						isActive ? 'font-bold' : 'font-medium',
					)}
				>
					{labelText}
				</span>
				{badge}
			</Link>
		</li>
	);
}
