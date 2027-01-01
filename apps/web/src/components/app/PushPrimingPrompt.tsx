'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { apiFetch } from '@/core/infra/api-client';
import {
	isPushHandoverDue,
	isPushOptedOut,
	isPushPrimingDismissed,
	PUSH_PRIMING_DISMISS_KEY,
	shouldAutoResubscribePush,
	shouldShowPushPriming,
} from '@/core/notifications/push-priming';
import {
	currentKeySubscription,
	isPushSupported,
	persistExistingWebPushSubscription,
	subscribeWebPush,
} from '@/core/notifications/push-subscribe';
import { formatPushActivationError } from '@/core/notifications/web-push-errors';
import { isEditingTarget, safeLocalStorage } from '@/core/utils/browser';
import { useMessage } from '@/shared/i18n/message';
import posthog from '@/shared/lib/analytics';
import { cn } from '@/shared/lib/cn';
import { PUSH_ENDPOINT_HEADER } from '@/shared/lib/member-header';

/** The offer moves on the start page and mounts again; it counts once per page session. */
let shownSent = false;

function rememberDismissed(): void {
	try {
		safeLocalStorage()?.setItem(PUSH_PRIMING_DISMISS_KEY, String(Date.now()));
	} catch {
		// Storage blocked (private mode): the dismissal is not persisted.
	}
}

/**
 * One-time inline offer to enable push. Mounted for every member with a resolved identity
 * (see app/wg/[code]/_components/WgHome.tsx), so it shows up on a fresh device without join/create flows
 * knowing about it. `Notification.requestPermission()` runs only from the member's tap on the
 * card, never automatically.
 */
export function PushPrimingPrompt({ code, memberId }: { code: string; memberId: string }) {
	const t = useTranslations('shell.pushPriming');
	const tReasons = useTranslations('settings.notifications.reasons');
	const [visible, setVisible] = useState(false);
	const [busy, setBusy] = useState(false);
	const [activationError, setActivationError] = useState<string | null>(null);
	/** Refused in the browser: it does not ask again, so only its settings can change that. */
	const [blocked, setBlocked] = useState(false);
	const cardRef = useRef<HTMLDivElement>(null);
	const toast = useToast();
	const message = useMessage();

	// The card can sit at the page end: the error line makes it taller, so bring it fully back
	// into view (above the bottom navigation, see scroll-mb on the card).
	useEffect(() => {
		if (activationError || blocked) cardRef.current?.scrollIntoView({ block: 'nearest' });
	}, [activationError, blocked]);

	useEffect(() => {
		const supported = isPushSupported();
		const dismissed = isPushPrimingDismissed(
			safeLocalStorage()?.getItem(PUSH_PRIMING_DISMISS_KEY) ?? null,
		);
		// Typing can start between mount and show, so editingTarget is rechecked below.
		const eligible = shouldShowPushPriming({
			supported,
			configured: !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
			permission: supported ? Notification.permission : null,
			dismissed,
			editingTarget: false,
		});
		if (!eligible) return;
		if (!isEditingTarget()) setVisible(true);
		// Retract immediately if the user starts editing while the offer is visible.
		const onFocusIn = () => {
			if (isEditingTarget()) setVisible(false);
		};
		window.addEventListener('focusin', onFocusIn);
		return () => {
			window.removeEventListener('focusin', onFocusIn);
		};
	}, []);

	// Re-creates a lost subscription silently when permission is already granted (see
	// shouldAutoResubscribePush). Never requests permission; the first grant goes through the
	// card or Settings. Independent of the card state above.
	useEffect(() => {
		let cancelled = false;
		async function autoResubscribe(): Promise<void> {
			const supported = isPushSupported();
			const configured = !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
			const permission = supported ? Notification.permission : null;
			if (permission !== 'granted' || !configured) return;
			let existing: PushSubscription | null | undefined;
			try {
				const registration = await navigator.serviceWorker.getRegistration();
				if (cancelled) return;
				existing = await currentKeySubscription(registration);
				if (cancelled) return;
			} catch {
				return;
			}
			const hasSubscription = !!existing;
			// One browser subscription serves every WG of the account; hand it over where it is missing.
			if (existing && !isPushOptedOut(memberId)) {
				const status = await apiFetch<{ pushOptIn: boolean; deviceRegistered?: boolean }>(
					`/api/wg/${encodeURIComponent(code)}/notifications`,
					{ memberId, headers: { [PUSH_ENDPOINT_HEADER]: existing.endpoint } },
				);
				if (cancelled || !status.ok || !isPushHandoverDue(status.data)) return;
				try {
					await persistExistingWebPushSubscription(code, memberId, existing);
				} catch {
					// Silent like the resubscribe below; Settings retries with a real error.
				}
				return;
			}
			if (
				!shouldAutoResubscribePush({
					supported,
					configured,
					permission,
					hasSubscription,
					optedOut: isPushOptedOut(memberId),
				})
			) {
				return;
			}
			try {
				await subscribeWebPush(code, memberId);
			} catch {
				// Silent: VAPID misconfig, network hiccup, etc. Settings still
				// offers a manual retry with a real error message.
			}
		}
		void autoResubscribe();
		return () => {
			cancelled = true;
		};
	}, [code, memberId]);

	// The focused button leaves the DOM with the card; park focus on the page instead of <body>.
	function hideCard(): void {
		rememberDismissed();
		setVisible(false);
		document.getElementById('main')?.focus({ preventScroll: true });
	}

	async function enable(): Promise<void> {
		if (busy) return;
		setBusy(true);
		setActivationError(null);
		try {
			await subscribeWebPush(code, memberId);
			posthog.capture('push_enabled');
			hideCard();
			toast.success(t('enabled'));
		} catch (err) {
			if (Notification.permission === 'denied') {
				// The pressed button goes away; focus moves on to the one that stays.
				cardRef.current?.querySelector<HTMLElement>('button:last-child')?.focus();
				setBlocked(true);
				posthog.capture('prompt_step', { prompt: 'push', step: 'blocked' });
			} else setActivationError(message(formatPushActivationError(err)));
		} finally {
			setBusy(false);
		}
	}

	useEffect(() => {
		if (!visible || shownSent) return;
		shownSent = true;
		posthog.capture('prompt_step', { prompt: 'push', step: 'shown' });
	}, [visible]);

	if (!visible) return null;

	return (
		<div
			role="status"
			aria-live="polite"
			aria-label={t('label')}
			ref={cardRef}
			className="flex scroll-mb-[calc(var(--app-nav-height,5rem)+0.5rem)] flex-col gap-5 overflow-hidden rounded-3xl bg-secondary p-[20px]"
		>
			{/* What arrives, as it looks on the lock screen. */}
			<div className="-mt-1 flex flex-col">
				<Notice title={t('example.due')} from={t('example.dueFrom')} className="-ml-8 -rotate-3" />
				<Notice
					title={t('example.message')}
					from={t('example.messageFrom')}
					className="-mt-1.5 -mr-8 ml-6 rotate-2"
				/>
			</div>
			<p className="text-2xl font-cut tracking-[-0.01em] text-balance">{t('title')}</p>
			{activationError && (
				<p role="alert" className="-mt-3 text-sm text-pretty text-destructive-text">
					{activationError}
				</p>
			)}
			{blocked && <p className="-mt-3 text-body text-pretty">{tReasons('blocked')}</p>}
			<div className="flex flex-wrap items-center gap-2">
				{!blocked && (
					<Button
						type="button"
						size="lg"
						onClick={() => void enable()}
						aria-disabled={busy}
						className="flex-[3_1_auto] px-[16px] text-[min(1rem,7vw)] aria-disabled:opacity-60"
					>
						{busy && <Spinner data-icon="inline-start" aria-hidden />}
						{t('enable')}
					</Button>
				)}
				<Button
					variant="ghost"
					size="lg"
					type="button"
					onClick={() => {
						if (!blocked) posthog.capture('prompt_step', { prompt: 'push', step: 'dismissed' });
						hideCard();
					}}
					className="flex-auto px-[16px] text-[min(1rem,7vw)] whitespace-nowrap"
				>
					{t('dismiss')}
				</Button>
			</div>
		</div>
	);
}

function Notice({ title, from, className }: { title: string; from: string; className: string }) {
	return (
		<div
			className={cn(
				'flex items-center gap-3 rounded-2xl bg-card p-3 pl-10 shadow-[0_8px_24px_rgb(0_0_0/0.1)]',
				className,
			)}
		>
			{/* biome-ignore lint/performance/noImgElement: a small local file, already cached as the app icon */}
			<img src="/icon-192.png?v=6" alt="" className="size-10" />
			<p className="min-w-0 leading-tight">
				<span className="block text-body font-semibold">{title}</span>
				<span className="text-meta text-muted-foreground">{from}</span>
			</p>
		</div>
	);
}
