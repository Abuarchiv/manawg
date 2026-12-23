'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { SheetBar } from '@/components/wg/SheetBar';
import { StatusCard } from '@/components/wg/StatusCard';
import { UnsentList } from '@/components/wg/UnsentList';
import { useOfflinePhotos } from '@/components/wg/use-offline-photos';
import { usePublishHeight } from '@/components/wg/use-publish-height';
import { useUnsent } from '@/components/wg/use-unsent';
import { useWg } from '@/components/wg/WgContextProvider';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import {
	countOfflineActions,
	getSyncedCountForWg,
	needsManualOfflineResolution,
	OFFLINE_SYNCED_EVENT,
	offlineQueueReplaySupported,
} from '@/core/offline/offline-client';
import {
	manualSyncResultMessage,
	OFFLINE_REPLAY_UNSUPPORTED_MESSAGE,
} from '@/core/offline/offline-copy';
import { useMessage } from '@/shared/i18n/message';

/** How long "back online" stays before the card folds away. */
const BACK_MS = 1800;
const FOLD_MS = 300;

export function OfflineBanner() {
	const t = useTranslations('shell.offlineBanner');
	const unsentTitle = useTranslations('offline.queue')('title');
	const render = useMessage();
	const renderRef = useRef(render);
	renderRef.current = render;
	const { wg, identity } = useWg();
	const online = useOnlineStatus();
	const unsent = useUnsent(wg.shareCode, identity.memberId);
	const count = unsent.entries.length;
	const held = unsent.entries.filter(needsManualOfflineResolution).length;
	const [listOpen, setListOpen] = useState(false);
	const toast = useToast();

	const [back, setBack] = useState<'shown' | 'leaving' | null>(null);
	useOfflinePhotos(online);

	// The card wraps instead of truncating, so its real height (small phones, large text) feeds
	// the sticky offsets of settings tabs and the chat frame via --offline-banner-height.
	const bannerRef = usePublishHeight('--offline-banner-height');

	useEffect(() => {
		const onSynced = (event: Event) => {
			const synced = getSyncedCountForWg(event, wg.shareCode);
			if (synced <= 0) return;
			const remaining = countOfflineActions(wg.shareCode, { memberId: identity.memberId });
			toast.success(
				renderRef.current(manualSyncResultMessage(synced, remaining, { offlineLabel: true })),
				{ key: 'synced' },
			);
		};
		window.addEventListener(OFFLINE_SYNCED_EVENT, onSynced);
		return () => window.removeEventListener(OFFLINE_SYNCED_EVENT, onSynced);
	}, [identity.memberId, wg.shareCode, toast]);

	const waiting = t('waiting', { count });
	// A live region only announces text written after it is mounted, so it stays mounted in every
	// state and receives text only when connectivity changes.
	const [announcement, setAnnouncement] = useState('');
	const offlineTextRef = useRef('');
	offlineTextRef.current = count > 0 ? `${t('offline')}. ${waiting}.` : `${t('offline')}.`;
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

	const canReplay = offlineQueueReplaySupported();
	const stuck = !canReplay || held >= count;
	const openList = (
		<Button
			type="button"
			variant={online ? 'default' : 'ghost'}
			onClick={() => setListOpen(true)}
			aria-label={t('reviewLabel')}
			className={online ? 'shrink-0' : 'shrink-0 bg-foreground/6'}
		>
			{t('review')}
		</Button>
	);

	return (
		<>
			<output className="sr-only" data-offline-banner-status>
				{announcement}
			</output>
			{!online || back ? (
				<StatusCard
					ref={bannerRef}
					data-offline-banner
					leaving={back === 'leaving'}
					{...(online ? {} : { thing: 'router' as const })}
					title={online ? backOnlineText : t('offline')}
					detail={count > 0 && (online ? t('sending') : waiting)}
					action={!online && count > 0 && openList}
				/>
			) : (
				count > 0 && (
					<StatusCard
						as="output"
						ref={bannerRef}
						data-offline-banner
						aria-live="polite"
						thing="box"
						title={stuck && canReplay ? t('check', { count: held }) : waiting}
						detail={
							canReplay
								? !stuck && t(unsent.failed ? 'notSent' : 'unsent')
								: render(OFFLINE_REPLAY_UNSUPPORTED_MESSAGE)
						}
						action={
							stuck ? (
								openList
							) : (
								<Button
									type="button"
									onClick={() => void unsent.send()}
									disabled={unsent.sending}
									aria-label={unsent.sending ? t('sendingLabel') : t('sendNowLabel')}
									className="shrink-0"
								>
									{unsent.sending && <Spinner aria-hidden />}
									{t('sendNow')}
								</Button>
							)
						}
					/>
				)
			)}
			<Drawer open={listOpen && count > 0} onOpenChange={setListOpen}>
				<DrawerContent>
					<SheetBar title={unsentTitle} />
					<div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">
						<UnsentList
							shareCode={wg.shareCode}
							memberId={identity.memberId}
							unsent={unsent}
							onLeave={() => setListOpen(false)}
						/>
					</div>
				</DrawerContent>
			</Drawer>
		</>
	);
}
