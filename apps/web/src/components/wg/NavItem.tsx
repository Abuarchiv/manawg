'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { navText } from '@/components/app/nav-text';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';

type NavIconKey = 'home' | 'chores' | 'shopping' | 'finances' | 'community';

/** Own icons, 24 x 24: an outline, and for the active tab a filled drawing. */
const OUTLINES: Record<NavIconKey, string> = {
	home: 'M3 11Q3 9 5 7.5L10 3.5Q12 2 14 3.5L19 7.5Q21 9 21 11V18Q21 21 18 21H15V15Q15 12 12 12Q9 12 9 15V21H6Q3 21 3 18Z',
	chores:
		'M19.6 2.2l-5.8 7.1M8.2 9.2l7.8 6.3M2.1 16.7c4.3-1.6 4.1-9.2 9.4-8.8 2.8.2 6.3 3.4 5.3 6.6-1 3.4-2.8 4.5-2.9 7.1C9.3 22 5.3 20.1 2.1 16.7ZM7.3 20l2.2-3',
	shopping: 'M6 7h12q2 0 2.2 2l1 9q.3 3-3.1 3H5.9q-3.4 0-3.1-3l1-9Q4 7 6 7ZM8 10V6a4 4 0 0 1 8 0v4',
	finances:
		'M20 8H6a3 3 0 0 1-.7-5.9L17 2v6M3 5v12q0 4 4 4h11q3 0 3-3v-7q0-3-3-3M21 13h-4a2 2 0 1 0 0 4h4',
	community:
		'M13.8 7.3a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0ZM2 19c0-3 3.3-5.2 7.6-5.2s7.5 2.2 7.5 5.2c0 2.1-15.1 2.1-15.1 0ZM17 4.1a3.5 3.5 0 0 1 .2 6.7M19 14.2q3 1 3 4.2',
};
const FILLED: Record<NavIconKey, ReactNode> = {
	home: <path fill="currentColor" d={OUTLINES.home} />,
	chores: (
		<>
			<path d="M19.6 2.2 12.8 10" strokeWidth={2.4} />
			<path
				fill="currentColor"
				stroke="none"
				d="M1 17C6 14 5.4 6 11.6 7.3 16 8.3 19 12 17.5 15c-1.6 3.2-2.4 5-2.4 7-5 0-10-1.3-14.1-5Z"
			/>
			<path className="stroke-(--tab-line)" strokeWidth={1.6} d="M6.5 10 16.8 18M6 21l3-4" />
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
	community: <path fill="currentColor" d={OUTLINES.community} />,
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
	/** Sub-pages of the section: the tab opens the last visited one (remembered per session). */
	slugs?: string[];
	/** What waits behind the tab. */
	badge?: ReactNode;
}

function readLastSlug(key: string, slugs: string[]): string | null {
	try {
		const stored = sessionStorage.getItem(key);
		return stored && slugs.includes(stored) ? stored : null;
	} catch {
		return null;
	}
}

export function NavItem({ href, label, iconKey, activePrefixes, slugs, badge }: NavItemProps) {
	const message = useMessage();
	const labelText = navText(label, message);
	const pathname = usePathname();
	// SSR and the first render use the default href (stable hydration); afterwards it switches
	// to the remembered sub-page.
	const [rememberedHref, setRememberedHref] = useState<string | null>(null);
	const base = href.slice(0, href.lastIndexOf('/'));
	const storageKey = `wg-tab:${base}:${iconKey}`;
	const slugsKey = slugs?.join(',') ?? '';
	useEffect(() => {
		if (!slugsKey) return;
		const list = slugsKey.split(',');
		const current = pathname?.replace(/\/+$/, '') ?? '';
		const match = current.startsWith(`${base}/`) ? current.slice(base.length + 1) : '';
		if (list.includes(match)) {
			try {
				sessionStorage.setItem(storageKey, match);
			} catch {
				// Private mode: the default tab stays.
			}
		}
		const last = readLastSlug(storageKey, list);
		setRememberedHref(last ? `${base}/${last}` : null);
	}, [pathname, slugsKey, base, storageKey]);
	const linkHref = rememberedHref ?? href;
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
				href={linkHref}
				// Full prefetch keeps the page payload in the router cache, so the first switch
				// does not suspend into loading.tsx (React holds a shown fallback for ~300 ms).
				prefetch
				aria-current={isActive ? (isCurrentPage ? 'page' : 'location') : undefined}
				data-bottom-nav-item
				onClick={(event) => {
					if (!isActive) haptic('light');
					// As in every app: a tap on the open tab leads back to its top.
					if (normalizedPath !== linkHref || location.search || event.metaKey || event.ctrlKey)
						return;
					event.preventDefault();
					window.scrollTo({ top: 0 });
				}}
				className={cn(
					'relative flex h-[calc(var(--tab-row)-8px)] w-full flex-col items-center justify-center gap-px rounded-full outline-none transition-[color,transform] duration-150 select-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-95',
					isActive ? 'text-foreground' : 'text-foreground/70',
				)}
			>
				<svg
					viewBox="0 0 24 24"
					aria-hidden="true"
					className="size-[min(1.5rem,28px)]"
					fill="none"
					stroke="currentColor"
					strokeWidth={1.8}
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					{isActive ? FILLED[iconKey] : <path d={OUTLINES[iconKey]} />}
				</svg>
				<span className="max-w-full text-center text-[length:min(0.75rem,3.2vw)] leading-[1.17] font-semibold tracking-[-0.01em] whitespace-nowrap">
					{labelText}
				</span>
				{badge}
			</Link>
		</li>
	);
}
