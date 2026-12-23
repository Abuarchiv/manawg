'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { StatusCard } from '@/components/wg/StatusCard';
import { useOfflinePhotos } from '@/components/wg/use-offline-photos';
import { usePublishHeight } from '@/components/wg/use-publish-height';
import { useWg } from '@/components/wg/WgContextProvider';
import { subscribeConnectivity, useOnlineStatus } from '@/core/hooks/use-online-status';
import {
	countOfflineActions,
	getSyncedCountForWg,
	needsManualOfflineResolution,
	OFFLINE_SYNCED_EVENT,
	offlineQueueReplaySupported,
	readOfflineQueue,
	subscribeOfflineQueueChanges,
	syncOfflineActions,
} from '@/core/offline/offline-client';
import {
	manualSyncResultMessage,
	OFFLINE_REPLAY_UNSUPPORTED_MESSAGE,
	SYNC_NOT_STARTED_MESSAGE,
} from '@/core/offline/offline-copy';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/** How long "back online" stays before the card folds away. */
const BACK_MS = 1800;
const FOLD_MS = 300;

function isScopedSyncEventForOtherWg(event: Event, shareCode: string): boolean {
	if (!(event instanceof CustomEvent)) return false;
	const syncedByShareCode = event.detail?.syncedByShareCode;
	if (!syncedByShareCode || typeof syncedByShareCode !== 'object') return false;
	const scoped = syncedByShareCode[shareCode];
	return typeof scoped !== 'number' || scoped <= 0;
}

export function OfflineBanner() {
	const t = useTranslations('shell.offlineBanner');
	const render = useMessage();
	const renderRef = useRef(render);
	renderRef.current = render;
	const { wg, identity } = useWg();
	const settingsDataHref = `/wg/${encodeURIComponent(wg.shareCode)}/settings#data`;
	const online = useOnlineStatus();
	const [queueCount, setQueueCount] = useState(0);
	// Actions sync will not retry; "Senden" cannot help with them.
	const [reviewCount, setReviewCount] = useState(0);
	const [syncing, setSyncing] = useState(false);
	// Only a warning stays in the bar; a finished sync is a toast so the page below never shifts.
	const [notice, setNotice] = useState<Message | null>(null);
	const toast = useToast();
	const syncingRef = useRef(false);

	const [back, setBack] = useState<'shown' | 'leaving' | null>(null);
	useOfflinePhotos(online);

	// The card wraps instead of truncating, so its real height (small phones, large text) feeds
	// the sticky offsets of settings tabs and the chat frame via --offline-banner-height.
	const bannerRef = usePublishHeight('--offline-banner-height');

	useEffect(() => {
		const update = (options?: { clearNotice?: boolean }) => {
			const nextCount = countOfflineActions(wg.shareCode, { memberId: identity.memberId });
			setQueueCount(nextCount);
			setReviewCount(
				readOfflineQueue().filter(
					(item) =>
						item.shareCode === wg.shareCode &&
						item.memberId === identity.memberId &&
						needsManualOfflineResolution(item),
				).length,
			);
			if (options?.clearNotice !== false) setNotice(null);
		};
		const updateFromEvent = () => update();
		const onSynced = (event: Event) => {
			if (isScopedSyncEventForOtherWg(event, wg.shareCode)) return;
			const synced = getSyncedCountForWg(event, wg.shareCode);
			if (synced > 0) {
				const remaining = countOfflineActions(wg.shareCode, { memberId: identity.memberId });
				toast.success(
					renderRef.current(manualSyncResultMessage(synced, remaining, { offlineLabel: true })),
				);
			}
			update({ clearNotice: synced <= 0 });
		};
		update();
		const unsubscribeConnectivity = subscribeConnectivity(updateFromEvent);
		const unsubscribeQueueChanges = subscribeOfflineQueueChanges(updateFromEvent);
		window.addEventListener(OFFLINE_SYNCED_EVENT, onSynced);
		return () => {
			unsubscribeConnectivity();
			unsubscribeQueueChanges();
			window.removeEventListener(OFFLINE_SYNCED_EVENT, onSynced);
		};
	}, [identity, wg.shareCode, toast]);

	const waiting = t('waiting', { count: queueCount });
	const offlineDetail = queueCount > 0 ? waiting : t('later');
	// A live region only announces text written after it is mounted, so it stays mounted in every
	// state and receives text only when connectivity changes.
	const [announcement, setAnnouncement] = useState('');
	const offlineTextRef = useRef('');
	offlineTextRef.current = `${t('offline')}. ${offlineDetail}.`;
	const wasOnlineRef = useRef(online);
	const backOnlineText = t('backOnline');
	useEffect(() => {
		if (wasOnlineRef.current === online) return;
		wasOnlineRef.current = online;
		setAnnouncement(online ? `${backOnlineText}.` : offlineTextRef.current);
		if (!online) {
			setBack(null);
			return;
		}
		setBack('shown');
		const fold = setTimeout(() => setBack('leaving'), BACK_MS);
		const gone = setTimeout(() => setBack(null), BACK_MS + FOLD_MS);
		return () => {
			clearTimeout(fold);
			clearTimeout(gone);
		};
	}, [online, backOnlineText]);
	const statusRegion = (
		<output className="sr-only" data-offline-banner-status>
			{announcement}
		</output>
	);

	async function retry(): Promise<void> {
		if (syncingRef.current) return;
		syncingRef.current = true;
		setSyncing(true);
		try {
			const before = countOfflineActions(wg.shareCode, { memberId: identity.memberId });
			const synced = await syncOfflineActions(wg.shareCode, {
				force: true,
				memberId: identity.memberId,
			});
			const after = countOfflineActions(wg.shareCode, { memberId: identity.memberId });
			setQueueCount(after);
			// A successful sync already toasts through the synced-event listener above.
			if (synced <= 0 && before > 0 && after > 0) {
				setNotice({ key: 'shell.offlineBanner.notSent' });
			}
		} catch {
			setQueueCount(countOfflineActions(wg.shareCode, { memberId: identity.memberId }));
			setNotice(SYNC_NOT_STARTED_MESSAGE);
		} finally {
			syncingRef.current = false;
			setSyncing(false);
		}
	}

	if (!online || back) {
		return (
			<>
				{statusRegion}
				<StatusCard
					ref={bannerRef}
					data-offline-banner
					leaving={back === 'leaving'}
					{...(online ? {} : { thing: 'router' as const })}
					title={online ? backOnlineText : t('offline')}
					detail={online ? queueCount > 0 && t('sending') : offlineDetail}
					action={
						!online && (
							<Link
								href="/offline"
								aria-label={t('reviewLabel')}
								className={cn(buttonVariants({ variant: 'ghost' }), 'shrink-0 bg-foreground/6')}
							>
								{t('review')}
							</Link>
						)
					}
				/>
			</>
		);
	}

	if (queueCount === 0) return statusRegion;
	const replayUnsupported = !offlineQueueReplaySupported();
	const nothingToRetry = replayUnsupported || reviewCount >= queueCount;

	return (
		<>
			{statusRegion}
			<StatusCard
				as="output"
				ref={bannerRef}
				data-offline-banner
				aria-live="polite"
				thing="box"
				title={nothingToRetry && !replayUnsupported ? t('check', { count: reviewCount }) : waiting}
				detail={render(
					notice ??
						(replayUnsupported
							? OFFLINE_REPLAY_UNSUPPORTED_MESSAGE
							: { key: 'shell.offlineBanner.unsent' }),
				)}
				action={
					nothingToRetry ? (
						<Link
							href={settingsDataHref}
							aria-label={t('reviewLabel')}
							className={cn(buttonVariants(), 'shrink-0')}
						>
							{t('review')}
						</Link>
					) : (
						<Button
							type="button"
							onClick={() => void retry()}
							disabled={syncing}
							aria-label={syncing ? t('sendingLabel') : t('sendNowLabel')}
							className="shrink-0"
						>
							{syncing && <Spinner aria-hidden />}
							{t('sendNow')}
						</Button>
					)
				}
			/>
		</>
	);
}
