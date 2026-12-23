'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StageSheet } from '@/components/wg/Stage';
import { InviteSheet } from '@/components/wg/settings/InviteSheet';
import { MemberSheet } from '@/components/wg/settings/MemberSheet';
import { SettingsStage } from '@/components/wg/settings/SettingsStage';
import { useInviteLink } from '@/components/wg/settings/use-invite-link';
import { useWg } from '@/components/wg/WgContextProvider';
import {
	buildEmptyExportSummary,
	buildExportSummaryFromCounts,
	type ExportSectionCounts,
} from '@/composition/export';
import { wgLoadError } from '@/core/guards/load-errors';
import {
	getSettingsTabFromHash,
	SETTINGS_TABS,
	type SettingsTab,
} from '@/core/guards/settings-tabs';
import { apiFetch } from '@/core/infra/api-client';
import type { Message } from '@/shared/i18n/message';
import { useMessage } from '@/shared/i18n/message';
import { storyThings } from '../_components/story-things';
import { useMemberFacts } from './use-member-facts';

// Heading, faces and the theme pictures, the shape of the first tab, so the content barely jumps.
const tabFallback = () => (
	<div className="grid gap-3" aria-hidden>
		<Skeleton className="my-2 h-7 w-32" />
		<div className="flex gap-12">
			<Skeleton className="size-[46px] rounded-full" />
			<Skeleton className="size-[46px] rounded-full" />
			<Skeleton className="size-[46px] rounded-full" />
		</div>
		<Skeleton className="mt-6 h-6 w-32" />
		<div className="grid grid-cols-3 gap-2.5">
			<Skeleton className="h-[90px] rounded-[17px]" />
			<Skeleton className="h-[90px] rounded-[17px]" />
			<Skeleton className="h-[90px] rounded-[17px]" />
		</div>
	</div>
);

// Each tab is its own chunk: importing all four statically would put every one in this route's
// first-load bundle. ssr:false because the page is a client component behind a resolved local
// identity; there is no server render of these panels to preserve. All chunks are prefetched
// after mount (see below) so tab switches keep working offline.
const loadProfileTab = () => import('@/components/wg/settings/ProfileTab');
const loadNotificationSection = () => import('@/components/wg/settings/NotificationSection');
const loadAccessTab = () => import('@/components/wg/settings/AccessTab');
const loadDataTab = () => import('@/components/wg/settings/DataTab');

const ProfileTab = dynamic(() => loadProfileTab().then((m) => m.ProfileTab), {
	ssr: false,
	loading: tabFallback,
});
const NotificationSection = dynamic(
	() => loadNotificationSection().then((m) => m.NotificationSection),
	{
		ssr: false,
		loading: tabFallback,
	},
);
const AccessTab = dynamic(() => loadAccessTab().then((m) => m.AccessTab), {
	ssr: false,
	loading: tabFallback,
});
const DataTab = dynamic(() => loadDataTab().then((m) => m.DataTab), {
	ssr: false,
	loading: tabFallback,
});

export default function SettingsPage() {
	const { wg, members, identity, refreshMembers } = useWg();
	const t = useTranslations('settings');
	const m = useMessage();
	const inviteLink = useInviteLink(wg.shareCode, identity.memberId);
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const [exportSummary, setExportSummary] =
		useState<ReturnType<typeof buildExportSummaryFromCounts>>(buildEmptyExportSummary);
	const [exportSummaryError, setExportSummaryError] = useState<Message | null>(null);
	// The summary starts with zero counts so the CSV tiles are there at once; they are shown only once loaded.
	const [exportCountsLoaded, setExportCountsLoaded] = useState(false);
	// The hash is read in the mount effect below: reading it here would differ from the server render.
	const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
	const [openMemberId, setOpenMemberId] = useState<string | null>(null);
	const openMember = members.find((member) => member.id === openMemberId) ?? null;
	// For a flatmate's sheet and for leaving, which is on the access tab.
	const facts = useMemberFacts(
		wg.shareCode,
		identity.memberId,
		openMember !== null || activeTab === 'access',
	);
	const debts = facts === null ? null : facts?.debts;
	const latest = new Set(
		facts?.stories
			.filter((story) => story.memberId === openMemberId)
			.flatMap((story) => storyThings(story)),
	);

	// The layout's roster has no roles; load them so that the admin badge is right from the start.
	useEffect(() => {
		void refreshMembers();
	}, [refreshMembers]);

	// Preload tab chunks: offline, every tab switch would otherwise fail, and the import stays cached.
	useEffect(() => {
		void loadProfileTab();
		void loadNotificationSection();
		void loadAccessTab();
		void loadDataTab();
	}, []);

	// Load the export summary only once the data tab opens; afterwards it stays in state.
	const exportSummaryLoaded = useRef(false);
	useEffect(() => {
		if (activeTab !== 'data' || exportSummaryLoaded.current) return;
		let cancelled = false;
		void (async () => {
			const result = await apiFetch<{ counts: ExportSectionCounts }>(
				`/api/wg/${encodedShareCode}/export?summary=counts`,
				{ memberId: identity.memberId },
			);
			if (cancelled) return;
			if (!result.ok) {
				setExportSummaryError(
					wgLoadError({ key: 'settings.data.summaryLead' }, result.status, result.error),
				);
				return;
			}
			setExportSummary(buildExportSummaryFromCounts(result.data.counts));
			setExportCountsLoaded(true);
			setExportSummaryError(null);
			exportSummaryLoaded.current = true;
		})();
		return () => {
			cancelled = true;
		};
	}, [activeTab, encodedShareCode, identity.memberId]);

	// After a tab switch the page either stands at its top or the strip sticks with the new content
	// right below it. Anywhere between, and on a tab too short to get there, the stage would be half gone.
	const previousTab = useRef(activeTab);
	useEffect(() => {
		if (previousTab.current === activeTab) return;
		previousTab.current = activeTab;
		const frame = requestAnimationFrame(() => {
			const strip = document.querySelector<HTMLElement>('[data-sticky-tabs]');
			const panel = document.querySelector<HTMLElement>('[role="tabpanel"]');
			if (!strip || !panel) return;
			strip
				.querySelector('[aria-selected="true"]')
				?.scrollIntoView({ block: 'nearest', inline: 'center' });
			const start =
				window.scrollY +
				panel.getBoundingClientRect().top -
				strip.offsetHeight -
				Number.parseFloat(getComputedStyle(strip).top);
			const reachable =
				window.scrollY >= start &&
				document.documentElement.scrollHeight - window.innerHeight >= start;
			window.scrollTo({ top: reachable ? start : 0 });
		});
		return () => cancelAnimationFrame(frame);
	}, [activeTab]);

	useEffect(() => {
		const update = () => setActiveTab(getSettingsTabFromHash(window.location.hash));
		window.addEventListener('hashchange', update);
		update();
		return () => window.removeEventListener('hashchange', update);
	}, []);

	// WCAG 2.4.11: measure the sticky tab strip so the scroll-padding rule in
	// globals.css (html:has([data-sticky-tabs])) clears exactly its height,
	// including when text scaling wraps it onto a second line.
	useEffect(() => {
		const tabsList = document.querySelector<HTMLElement>('[data-sticky-tabs]');
		if (!tabsList) return;
		const setHeight = () => {
			document.documentElement.style.setProperty(
				'--settings-tabs-height',
				`${tabsList.getBoundingClientRect().height}px`,
			);
		};
		setHeight();
		const observer = new ResizeObserver(setHeight);
		observer.observe(tabsList);
		return () => observer.disconnect();
	}, []);

	function showTab(tab: SettingsTab): void {
		window.history.replaceState(null, '', SETTINGS_TABS.find(({ id }) => id === tab)?.hash);
		setActiveTab(tab);
	}

	return (
		<div data-household-content className="mx-auto flex w-full min-w-0 flex-1 flex-col">
			<h1 className="sr-only">{t('title')}</h1>
			<SettingsStage />
			{/* Clipped (not hidden, the strip has to stick): the strip would square off the round corners. */}
			<StageSheet className="flex-1 gap-0 overflow-clip pt-1">
				<Tabs
					className="min-w-0 flex-1"
					value={activeTab}
					onValueChange={(next) => {
						const target = SETTINGS_TABS.find((tab) => tab.id === next);
						if (target) showTab(target.id);
					}}
				>
					{/* One line, also on a narrow phone; it scrolls when large text needs the room, so the
					    strip stays low while it sticks. */}
					<TabsList
						data-sticky-tabs
						className="sticky z-10 -mx-5 flex w-auto max-w-none flex-nowrap scroll-px-3 justify-between gap-0 overflow-x-auto rounded-none bg-background px-[clamp(0.375rem,7.3vw-1.08rem,0.75rem)] pt-3 pb-2 shadow-[0_-1.25rem_0_var(--background)] [scrollbar-width:none]"
						style={{
							top: 'calc(env(safe-area-inset-top, 0px) + var(--banner-stack-height, 0px) + var(--app-header-height, 0px))',
						}}
					>
						{SETTINGS_TABS.map((tab) => (
							<TabsTrigger
								key={tab.id}
								value={tab.id}
								id={`tab-${tab.id}`}
								className="min-h-11 flex-none px-[clamp(0.375rem,10.5vw-1.7rem,0.875rem)] text-[length:min(var(--text-meta),7vw)] whitespace-nowrap text-muted-foreground not-forced-colors:data-active:bg-transparent! not-forced-colors:data-active:text-foreground! data-active:shadow-none! after:inset-x-2! after:bottom-0! after:rounded-full data-active:after:opacity-100"
							>
								{m({ key: tab.label })}
							</TabsTrigger>
						))}
					</TabsList>

					<TabsContent
						value={activeTab}
						className="mt-1 flex min-w-0 flex-col gap-9 outline-none motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
						key={activeTab}
					>
						{activeTab === 'profile' && (
							<ProfileTab onInvite={inviteLink.start} onOpenMember={setOpenMemberId} />
						)}

						{activeTab === 'notifications' && (
							<NotificationSection code={wg.shareCode} memberId={identity.memberId} />
						)}

						{activeTab === 'access' && (
							<AccessTab
								wg={wg}
								members={members}
								identity={identity}
								inviteLink={inviteLink}
								debts={debts}
							/>
						)}

						{activeTab === 'data' && (
							<DataTab
								wg={wg}
								identity={identity}
								exportSummary={exportSummary}
								exportSummaryError={exportSummaryError}
								exportCountsLoaded={exportCountsLoaded}
							/>
						)}
					</TabsContent>
				</Tabs>
			</StageSheet>
			<InviteSheet link={inviteLink} />
			<MemberSheet
				member={openMember}
				debts={debts}
				latest={[...latest]}
				onClose={() => setOpenMemberId(null)}
			/>
		</div>
	);
}
