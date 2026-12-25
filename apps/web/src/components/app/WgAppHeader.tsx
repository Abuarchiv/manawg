'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';
import { navText } from '@/components/app/nav-text';
import { DETAIL_PAGES, WG_SECTIONS } from '@/components/app/navigation';
import { BackLink } from '@/components/wg/BackLink';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useAppIconBadge } from '@/components/wg/use-wg-counts';
import { useWg } from '@/components/wg/WgContextProvider';
import { SETTINGS_TABS } from '@/core/guards/settings-tabs';
import { useSettingsTab } from '@/core/hooks/use-settings-tab';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

const TITLE = 'app-header-title min-w-0 flex-1 truncate font-cut';

/** Large, but on a narrow phone or with zoomed text only as large as the room beside the buttons. */
const fittingSize = (letters: number, taken: number) =>
	`min(1.75rem, calc((min(100vw, var(--app-frame-width)) - ${taken}px) / ${Math.max(letters, 1) * 0.56}))`;

/**
 * One header for all WG pages: the large title on the left, the own face as the way to
 * the settings on the right. The start page's title is the page <h1>; every other page has its own <h1>,
 * so the title here is decorative.
 */
export function WgAppHeader() {
	const t = useTranslations('shell.header');
	const message = useMessage();
	const { wg, identity } = useWg();
	const pathname = usePathname() ?? '';
	const baseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	const slug = pathname.split('/')[3] ?? '';
	const settingsTab = useSettingsTab();
	const inner =
		slug === 'settings' && settingsTab !== 'profile'
			? SETTINGS_TABS.find(({ id }) => id === settingsTab)
			: undefined;
	const detail = DETAIL_PAGES[slug];
	const title =
		inner?.label ?? detail?.title ?? WG_SECTIONS.find((section) => section.slug === slug)?.label;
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
			className="app-header pointer-events-none sticky top-[calc(env(safe-area-inset-top,0px)+var(--banner-stack-height,0px))] z-20 mx-auto flex w-full max-w-[var(--app-frame-width)] items-center gap-[10px] px-[20px] pt-2 pb-1.5 [&>a]:pointer-events-auto"
		>
			{detail && (
				<BackLink
					href={inner ? '#profile' : `${baseHref}${detail.back}`}
					label={navText(inner ? detail.title : detail.backLabel, message)}
				/>
			)}
			{slug === '' ? (
				<h1
					aria-label={t('startLabel', { name: wg.name })}
					title={wg.name}
					className={cn(TITLE, 'leading-tight')}
					style={{ fontSize: `max(1.25rem, ${fittingSize(wg.name.length, 94)})` }}
				>
					{wg.name}
				</h1>
			) : (
				<p
					aria-hidden
					className={cn(TITLE, 'leading-tight')}
					style={{
						fontSize: fittingSize(titleText.length, slug === 'settings' ? 94 : detail ? 148 : 94),
					}}
				>
					{titleText}
				</p>
			)}
			{/* The settings are the person's own page: no link to itself, and the title needs the room. */}
			{slug !== 'settings' && (
				<Link
					href={`${baseHref}/settings`}
					aria-label={t('settingsLabel')}
					className="flex size-[44px] shrink-0 items-center justify-center rounded-full"
				>
					<MemberAvatar name={identity.name} size={36} />
				</Link>
			)}
		</header>
	);
}
