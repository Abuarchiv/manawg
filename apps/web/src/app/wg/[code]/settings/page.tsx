'use client';

import dynamic from 'next/dynamic';
import { useLocale } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { StageSheet } from '@/components/wg/Stage';
import { InviteSheet } from '@/components/wg/settings/InviteSheet';
import { MemberSheet } from '@/components/wg/settings/MemberSheet';
import { SETTINGS_TITLE_ID } from '@/components/wg/settings/rows';
import { SettingsStage } from '@/components/wg/settings/SettingsStage';
import { useInviteLink } from '@/components/wg/settings/use-invite-link';
import { useWg } from '@/components/wg/WgContextProvider';
import {
	buildEmptyExportSummary,
	buildExportSummaryFromCounts,
	type ExportSectionCounts,
} from '@/composition/export';
import { wgLoadError } from '@/core/guards/load-errors';
import { SETTINGS_TABS } from '@/core/guards/settings-tabs';
import { useSettingsTab } from '@/core/hooks/use-settings-tab';
import { apiFetch } from '@/core/infra/api-client';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import { useMessage } from '@/shared/i18n/message';
import { whenOnline } from '@/shared/lib/when-online';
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
			<Skeleton className="h-[90px] rounded-2xl" />
			<Skeleton className="h-[90px] rounded-2xl" />
			<Skeleton className="h-[90px] rounded-2xl" />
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

const ProfileTab = dynamic(
	whenOnline(() => loadProfileTab().then((m) => m.ProfileTab)),
	{
		ssr: false,
		loading: tabFallback,
	},
);
const NotificationSection = dynamic(
	whenOnline(() => loadNotificationSection().then((m) => m.NotificationSection)),
	{
		ssr: false,
		loading: tabFallback,
	},
);
const AccessTab = dynamic(
	whenOnline(() => loadAccessTab().then((m) => m.AccessTab)),
	{
		ssr: false,
		loading: tabFallback,
	},
);
const DataTab = dynamic(
	whenOnline(() => loadDataTab().then((m) => m.DataTab)),
	{
		ssr: false,
		loading: tabFallback,
	},
);

export default function SettingsPage() {
	const locale = useLocale() as Locale;
	const { wg, members, identity, refreshMembers } = useWg();
	const m = useMessage();
	const inviteLink = useInviteLink(wg.shareCode, identity.memberId);
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const [exportSummary, setExportSummary] =
		useState<ReturnType<typeof buildExportSummaryFromCounts>>(buildEmptyExportSummary);
	const [exportSummaryError, setExportSummaryError] = useState<Message | null>(null);
	// The summary starts with zero counts so the CSV tiles are there at once; they are shown only once loaded.
	const [exportCountsLoaded, setExportCountsLoaded] = useState(false);
	const activeTab = useSettingsTab();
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
			.flatMap((story) => storyThings(story, locale)),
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

	// Another page of the settings starts at its top, and a screen reader hears its name.
	const previousTab = useRef(activeTab);
	useEffect(() => {
		if (previousTab.current === activeTab) return;
		previousTab.current = activeTab;
		window.scrollTo({ top: 0 });
		document.getElementById(SETTINGS_TITLE_ID)?.focus({ preventScroll: true });
	}, [activeTab]);

	return (
		<div data-household-content className="mx-auto flex w-full min-w-0 flex-1 flex-col">
			<h1 id={SETTINGS_TITLE_ID} tabIndex={-1} className="sr-only">
				{m({
					key: SETTINGS_TABS.find(({ id }) => id === activeTab)?.label ?? 'shell.nav.settings',
				})}
			</h1>
			{activeTab === 'profile' && <SettingsStage />}
			<StageSheet className="flex-1 gap-0">
				<div
					key={activeTab}
					className="flex min-w-0 flex-col gap-8 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
				>
					{activeTab === 'profile' && (
						<ProfileTab wg={wg} onInvite={inviteLink.start} onOpenMember={setOpenMemberId} />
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
				</div>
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
