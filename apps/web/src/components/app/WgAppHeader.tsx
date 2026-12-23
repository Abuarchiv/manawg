'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';
import { navText } from '@/components/app/nav-text';
import { DETAIL_PAGES, getWgSection } from '@/components/app/navigation';
import { BackLink } from '@/components/wg/BackLink';
import { ChatTopBarLink } from '@/components/wg/ChatTopBarLink';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useAppIconBadge } from '@/components/wg/use-wg-counts';
import { useWg } from '@/components/wg/WgContextProvider';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

const TITLE = 'app-header-title min-w-0 flex-1 truncate font-cut';

/** Large, but on a narrow phone or with zoomed text only as large as the room beside the buttons. */
const fittingSize = (letters: number, taken: number) =>
	`min(2.25rem, calc((min(100vw, var(--app-frame-width)) - ${taken}px) / ${Math.max(letters, 1) * 0.42}))`;

/**
 * One header for all WG pages: the large title on the left, chat and settings as floating glass
 * buttons on the right. The start page's title is the page <h1>; every other page has its own <h1>,
 * so the title here is decorative.
 */
export function WgAppHeader() {
	const t = useTranslations('shell.header');
	const message = useMessage();
	const { wg, identity } = useWg();
	const pathname = usePathname() ?? '';
	const baseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	const slug = pathname.split('/')[3] ?? '';
	const detail = DETAIL_PAGES[slug];
	const title = detail?.title ?? getWgSection(pathname)?.label;
	const titleText = title ? navText(title, message) : '';
	const ref = useRef<HTMLElement>(null);
	useAppIconBadge();
	// The chat computes its frame height from the viewport and needs the header height.
	useLayoutEffect(() => {
		const header = ref.current;
		if (!header) return;
		const root = header.ownerDocument.documentElement;
		const measure = () =>
			root.style.setProperty('--app-header-height', `${header.getBoundingClientRect().height}px`);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(header);
		return () => {
			observer.disconnect();
			root.style.removeProperty('--app-header-height');
		};
	}, []);

	return (
		<header
			ref={ref}
			data-app-chrome
			className="app-header pointer-events-none sticky top-[calc(env(safe-area-inset-top,0px)+var(--banner-stack-height,0px))] z-20 mx-auto flex w-full max-w-[var(--app-frame-width)] items-center gap-[10px] px-[16px] pt-2 pb-1.5 [&>a]:pointer-events-auto"
		>
			{detail && (
				<BackLink href={`${baseHref}${detail.back}`} label={navText(detail.backLabel, message)} />
			)}
			{slug === '' ? (
				<h1
					aria-label={t('startLabel', { name: wg.name })}
					title={wg.name}
					className={cn(TITLE, 'leading-tight')}
					style={{ fontSize: `max(1.25rem, ${fittingSize(wg.name.length, 142)})` }}
				>
					{wg.name}
				</h1>
			) : (
				<p
					aria-hidden
					className={cn(TITLE, 'text-[min(2.25rem,11vw)] leading-tight')}
					style={{
						fontSize: fittingSize(titleText.length, slug === 'settings' ? 86 : detail ? 196 : 142),
					}}
				>
					{titleText}
				</p>
			)}
			{/* The settings are the person's own page: no link to itself, and the title needs the room. */}
			{slug !== 'settings' && (
				<>
					<ChatTopBarLink
						href={`${baseHref}/chat`}
						className="glass relative flex size-[44px] shrink-0 items-center justify-center rounded-full"
					/>
					<Link
						href={`${baseHref}/settings`}
						aria-label={t('settingsLabel')}
						className="glass flex size-[44px] shrink-0 items-center justify-center rounded-full"
					>
						<MemberAvatar name={identity.name} size={36} />
					</Link>
				</>
			)}
		</header>
	);
}
