'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { WgSummary } from '@/components/wg/WgContextProvider';
import type { DashboardData } from '@/composition/dashboard-data';
import { nextEventsWindow } from '@/composition/dashboard-insights';
import { wgLoadError } from '@/core/guards/load-errors';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { subscribeVisibility, useOnlineStatus } from '@/core/hooks/use-online-status';
import { getSyncedCountForWg, OFFLINE_SYNCED_EVENT } from '@/core/offline/offline-client';
import { useWgChange } from '@/core/sync/wg-changes';
import { dayKeyOf, instantOfDay } from '@/core/utils/flat-day';
import { expandRecurrence, type SerializedWgEvent } from '@/features/events/events';
import { useMessage } from '@/shared/i18n/message';

/** How often an event may turn to "ongoing" or leave the page while nobody touches it. */
const AGENDA_TICK_MS = 30_000;

interface HomeDataIdentity {
	memberId: string;
}

/**
 * Reads for the start page: the dashboard and the events of today and tomorrow. Both refresh when
 * the flat changes, on focus and after an offline sync. The clock of the events runs on without a
 * read, and the days move at the flat's midnight.
 */
export function useHomeData(
	{ shareCode, timeZone }: Pick<WgSummary, 'shareCode' | 'timeZone'>,
	identity: HomeDataIdentity,
) {
	const online = useOnlineStatus();
	const message = useMessage();
	const [todayKey, setTodayKey] = useState(() => dayKeyOf(new Date(), timeZone));
	const [agendaNow, setAgendaNow] = useState(() => Date.now());
	const encodedShareCode = encodeURIComponent(shareCode);
	const eventDays = useMemo(
		() => nextEventsWindow(timeZone, instantOfDay(todayKey, timeZone)?.getTime()),
		[todayKey, timeZone],
	);
	const auth = { memberId: identity.memberId };
	const dashboardRead = useCachedFetch<DashboardData>(
		`/api/wg/${encodedShareCode}/dashboard`,
		auth,
	);
	const eventUrl = `/api/wg/${encodedShareCode}/events?from=${encodeURIComponent(eventDays.from.toISOString())}&to=${encodeURIComponent(eventDays.to.toISOString())}`;
	const eventRead = useCachedFetch<{ events: SerializedWgEvent[] }>(eventUrl, auth);
	const error = dashboardRead.error
		? message(
				wgLoadError(
					{ key: 'home.loadError.lead' },
					dashboardRead.error.status,
					dashboardRead.error.error,
				),
			)
		: null;
	const eventOccurrences = useMemo(
		() =>
			(eventRead.data?.events ?? []).flatMap((event) =>
				expandRecurrence(event, eventDays.from, eventDays.to, timeZone),
			),
		[eventRead.data, eventDays, timeZone],
	);

	const load = useCallback(() => {
		const now = Date.now();
		setAgendaNow(now);
		const nextTodayKey = dayKeyOf(new Date(now), timeZone);
		if (nextTodayKey !== todayKey) setTodayKey(nextTodayKey);
		else void eventRead.refresh();
		void dashboardRead.refresh();
	}, [todayKey, timeZone, dashboardRead.refresh, eventRead.refresh]);

	useEffect(() => {
		const timer = window.setInterval(() => {
			if (document.hidden) return;
			if (dayKeyOf(new Date(), timeZone) === todayKey) setAgendaNow(Date.now());
			else load();
		}, AGENDA_TICK_MS);
		return () => window.clearInterval(timer);
	}, [todayKey, timeZone, load]);

	useWgChange('data', load, {
		isStale: () => dashboardRead.error !== undefined || eventRead.error !== undefined,
	});
	useEffect(() => {
		const onShow = () => {
			if (document.visibilityState === 'visible') load();
		};
		const unsubscribeVisibility = subscribeVisibility((visible) => {
			if (visible) load();
		});
		// A queued chore completion reaches the server through the shell's background sync.
		const onSynced = (event: Event) => {
			if (getSyncedCountForWg(event, shareCode) > 0) load();
		};
		window.addEventListener('focus', onShow);
		window.addEventListener(OFFLINE_SYNCED_EVENT, onSynced);
		return () => {
			unsubscribeVisibility();
			window.removeEventListener('focus', onShow);
			window.removeEventListener(OFFLINE_SYNCED_EVENT, onSynced);
		};
	}, [load, shareCode]);

	return {
		online,
		data: dashboardRead.data ?? null,
		loading: dashboardRead.isLoading,
		error,
		eventsFailed: Boolean(eventRead.error),
		eventOccurrences,
		agendaNow,
		load,
	};
}
