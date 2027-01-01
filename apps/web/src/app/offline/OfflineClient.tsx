'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { Button, buttonVariants } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
	belongsToAccount,
	getKnownWgs,
	getLocalAccount,
	type KnownWg,
} from '@/core/auth/local-account';
import { subscribeConnectivity } from '@/core/hooks/use-online-status';
import {
	filterOfflineActionsForAuthUser,
	needsManualOfflineResolution,
	OFFLINE_QUEUE_EVENT,
	readOfflineQueue,
	syncOfflineActions,
} from '@/core/offline/offline-client';
import type { OfflineAction } from '@/core/offline/offline-queue';
import { keepListsAfterSync, readKeptList } from '@/features/shopping/kept-list';
import { overlayQueuedShopping } from '@/features/shopping/shopping-toggle';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { entryOf, KeptShoppingList } from './KeptShoppingList';
import { getAccountMemberships } from './offline-page-helpers';
import { UnsentEntries } from './UnsentEntries';

type Status = 'checking' | 'offline' | 'unreachable' | 'guest' | 'online';

const wgHref = (code: string, suffix = '') => `/wg/${encodeURIComponent(code)}${suffix}`;

// The session cookies are HttpOnly, so offline the account is the one this browser last loaded a
// member for; online, /api/wg/mine decides.
export function OfflineClient() {
	const t = useTranslations('entry.offline');
	const locale = useLocale() as Locale;
	const [knownWgs, setKnownWgs] = useState<KnownWg[]>([]);
	const [queue, setQueue] = useState<OfflineAction[]>([]);
	const [syncing, setSyncing] = useState(false);
	const [rechecking, setRechecking] = useState(false);
	const [notice, setNotice] = useState<string | null>(null);
	const [status, setStatus] = useState<Status>('checking');
	const syncAbortRef = useRef<AbortController | null>(null);
	const refreshGenerationRef = useRef(0);
	const localRef = useRef(false);

	const refresh = useCallback(async (): Promise<Status> => {
		const generation = ++refreshGenerationRef.current;
		// A tick shows at once, not only after the server failed to answer again.
		if (localRef.current) {
			setQueue(filterOfflineActionsForAuthUser(readOfflineQueue(), getLocalAccount()));
		}
		const show = (next: Status, wgs: KnownWg[], entries: OfflineAction[], note?: string) => {
			if (generation === refreshGenerationRef.current) {
				localRef.current = next === 'offline' || next === 'unreachable';
				setStatus(next);
				setKnownWgs(wgs);
				setQueue(entries);
				setNotice(note ?? null);
			}
			return next;
		};
		// Without an answer of the server: only what belongs to the account this browser knows.
		const showLocal = (next: 'offline' | 'unreachable') => {
			const account = getLocalAccount();
			const all = readOfflineQueue();
			const mine = filterOfflineActionsForAuthUser(all, account);
			return show(
				next === 'unreachable' && !account ? 'guest' : next,
				getKnownWgs().filter((wg) => belongsToAccount(wg.authUserId, account)),
				mine,
				// Entries of a different account are neither shown nor sent.
				account && mine.length < all.length ? t('otherAccount') : undefined,
			);
		};
		if (!navigator.onLine) return showLocal('offline');
		try {
			const memberships = await getAccountMemberships();
			if (!memberships) return show('guest', [], []);
			const members = new Set(memberships.map(({ code, memberId }) => `${code}:${memberId}`));
			const codes = new Set(memberships.map(({ code }) => code));
			return show(
				'online',
				getKnownWgs().filter((wg) => codes.has(wg.code)),
				readOfflineQueue().filter((entry) => members.has(`${entry.shareCode}:${entry.memberId}`)),
			);
		} catch {
			return showLocal('unreachable');
		}
	}, [t]);

	useEffect(() => {
		void refresh();
		const stopKeeping = keepListsAfterSync();
		const refreshOnEvent = () => void refresh();
		const unsubscribeConnectivity = subscribeConnectivity(refreshOnEvent);
		window.addEventListener(OFFLINE_QUEUE_EVENT, refreshOnEvent);
		window.addEventListener('storage', refreshOnEvent);
		return () => {
			syncAbortRef.current?.abort();
			stopKeeping();
			unsubscribeConnectivity();
			window.removeEventListener(OFFLINE_QUEUE_EVENT, refreshOnEvent);
			window.removeEventListener('storage', refreshOnEvent);
		};
	}, [refresh]);

	async function recheck(): Promise<void> {
		if (rechecking) return;
		setRechecking(true);
		// Offline the answer is there at once; the check stays long enough to be seen.
		const [next] = await Promise.all([
			refresh(),
			new Promise((resolve) => window.setTimeout(resolve, 400)),
		]);
		setRechecking(false);
		if (next === 'offline' || next === 'unreachable') {
			const time = dateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
			setNotice(t('still', { time: time.format(new Date()) }));
		}
	}

	async function send(): Promise<void> {
		if (syncAbortRef.current) return;
		const controller = new AbortController();
		const { signal } = controller;
		syncAbortRef.current = controller;
		setSyncing(true);
		setNotice(null);
		try {
			const memberships = (await getAccountMemberships(signal)) ?? [];
			let sent = 0;
			for (const { code, memberId } of memberships) {
				if (signal.aborted) return;
				if (queue.some((entry) => entry.shareCode === code && entry.memberId === memberId)) {
					sent += await syncOfflineActions(code, { force: true, memberId, signal });
				}
			}
			if (signal.aborted) return;
			if ((await refresh()) === 'online') {
				setNotice(sent > 0 ? t('sent', { count: sent }) : t('nothingSent'));
			}
		} catch {
			if (signal.aborted) return;
			await refresh();
			setNotice(t('sendFailed'));
		} finally {
			syncAbortRef.current = null;
			setSyncing(false);
		}
	}

	const online = status === 'online';
	const waiting = queue.length > 0;
	const canSend = online && queue.some((entry) => !needsManualOfflineResolution(entry));
	const queuedWg = knownWgs.find((wg) => queue.some((entry) => entry.shareCode === wg.code));
	const lastWg = knownWgs.reduce<KnownWg | null>(
		(latest, wg) => (!latest || wg.lastVisitedAt > latest.lastVisitedAt ? wg : latest),
		null,
	);
	// Online the flat itself is one tap away.
	const local = status === 'offline' || status === 'unreachable';
	const kept = local && lastWg ? readKeptList(lastWg.code) : null;
	const keptItems =
		kept && lastWg
			? overlayQueuedShopping(kept.items, queue, {
					shareCode: lastWg.code,
					memberId: kept.memberId,
				})
			: [];
	// The list shows its own entries where they belong, except those that need a decision.
	const inList = new Set(keptItems.map((item) => entryOf(item, queue)));
	const waitingElsewhere = queue.filter(
		(entry) => needsManualOfflineResolution(entry) || !inList.has(entry),
	);
	const checking = rechecking || status === 'checking';
	const title = t(`title.${status}`);
	// While something waits online, the list says it.
	const description =
		status === 'checking' || (online && waiting)
			? undefined
			: t(`description.${status === 'offline' && waiting ? 'saved' : status}`);

	return (
		<EntryFrame
			title={<span aria-live="polite">{title}</span>}
			sizeOf={title}
			description={description}
			photo="lyre"
			tall
		>
			{kept && lastWg && keptItems.length > 0 && (
				<KeptShoppingList
					shareCode={lastWg.code}
					kept={kept}
					items={keptItems}
					queue={queue}
					onFailed={() => setNotice(t('tickFailed'))}
				/>
			)}
			{waitingElsewhere.length > 0 && (
				<UnsentEntries
					entries={waitingElsewhere}
					editHref={online && queuedWg ? wgHref(queuedWg.code, '/settings#data') : null}
					onDiscardFailed={() => setNotice(t('discardFailed'))}
				/>
			)}
			<div className="flex flex-col gap-2.5">
				<output aria-live="polite" className="pb-2 text-body text-pretty empty:hidden">
					{notice}
				</output>
				{canSend && (
					<Button
						type="button"
						variant="plate"
						size="lg"
						onClick={() => void send()}
						aria-busy={syncing}
					>
						{syncing && <Spinner data-icon="inline-start" aria-hidden />}
						{t(syncing ? 'sending' : 'send')}
					</Button>
				)}
				{online && (
					<Link
						href={lastWg ? wgHref(lastWg.code) : '/'}
						className={buttonVariants({ size: 'lg', variant: canSend ? 'secondary' : 'plate' })}
					>
						{lastWg ? t('backTo', { name: lastWg.name }) : t('home')}
					</Link>
				)}
				{status === 'guest' && (
					<Link href="/login" className={buttonVariants({ variant: 'plate', size: 'lg' })}>
						{t('signIn')}
					</Link>
				)}
				{!online && status !== 'guest' && (
					<Button
						type="button"
						variant="plate"
						size="lg"
						onClick={() => void recheck()}
						aria-busy={checking}
					>
						{checking && <Spinner data-icon="inline-start" aria-hidden />}
						{t(checking ? 'checking' : 'recheck')}
					</Button>
				)}
			</div>
		</EntryFrame>
	);
}
