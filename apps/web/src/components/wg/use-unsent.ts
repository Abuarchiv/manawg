import { useEffect, useRef, useState } from 'react';
import { subscribeConnectivity } from '@/core/hooks/use-online-status';
import {
	countOfflineActions,
	OFFLINE_SYNCED_EVENT,
	readOfflineQueue,
	subscribeOfflineQueueChanges,
	syncOfflineActions,
} from '@/core/offline/offline-client';
import type { OfflineAction } from '@/core/offline/offline-queue';

/** What this member entered in this flat and what is still on this device only. */
export function useUnsent(shareCode: string, memberId: string) {
	const [entries, setEntries] = useState<OfflineAction[]>([]);
	const [sending, setSending] = useState(false);
	const [failed, setFailed] = useState(false);
	const sendingRef = useRef(false);

	useEffect(() => {
		const refresh = () => {
			setFailed(false);
			setEntries(
				readOfflineQueue().filter(
					(entry) => entry.shareCode === shareCode && entry.memberId === memberId,
				),
			);
		};
		refresh();
		const unsubscribeConnectivity = subscribeConnectivity(refresh);
		const unsubscribeQueue = subscribeOfflineQueueChanges(refresh);
		window.addEventListener(OFFLINE_SYNCED_EVENT, refresh);
		return () => {
			unsubscribeConnectivity();
			unsubscribeQueue();
			window.removeEventListener(OFFLINE_SYNCED_EVENT, refresh);
		};
	}, [shareCode, memberId]);

	async function send(): Promise<void> {
		if (sendingRef.current) return;
		sendingRef.current = true;
		setSending(true);
		setFailed(false);
		// An error means the same as nothing sent: the entries are still there.
		const sent = await syncOfflineActions(shareCode, { force: true, memberId }).catch(() => 0);
		setFailed(sent <= 0 && countOfflineActions(shareCode, { memberId }) > 0);
		sendingRef.current = false;
		setSending(false);
	}

	return { entries, sending, failed, send };
}
