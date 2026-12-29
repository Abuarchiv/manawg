'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CloseIcon } from '@/components/ui/icons';
import { useHasToasts } from '@/components/ui/Toast';
import { isEditingTarget, safeLocalStorage } from '@/core/utils/browser';
import posthog from '@/shared/lib/analytics';
import { cn } from '@/shared/lib/cn';
import {
	type BeforeInstallEvent,
	isAppInstalled,
	isIosLikeDevice,
	subscribeInstall,
	triggerInstall,
} from '@/shared/lib/pwa-install';

// The sheet with the manual steps pulls in the whole drawer stack, so it loads only when the
// prompt shows it. The fallback is a disabled button of the same size, so the prompt does not jump.
const InstallButton = dynamic(() => import('./InstallButton').then((m) => m.InstallButton), {
	loading: InstallButtonPlaceholder,
});

function InstallButtonPlaceholder() {
	const t = useTranslations('shell.installPrompt');
	return (
		<Button type="button" disabled>
			{t('install')}
		</Button>
	);
}

// Not under `manawg:`/`manawg_`: signing out wipes those, and a dismissal is a device choice.
const DISMISSED_KEY = 'manawg-install-dismissed-at';
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
/** Delay before the prompt appears, so it does not compete with the first paint. */
const SHOW_DELAY_MS = 1200;
/** Gap in px between the prompt and the content that ends above it. */
const PROMPT_GAP_PX = 6;
/** One request at a time: the invitation of a new flat goes first. */
const WAITS_FOR_INVITE = '[html:has([data-invite-card])_&]:hidden';

function dismissedRecently(): boolean {
	const at = Number(safeLocalStorage()?.getItem(DISMISSED_KEY));
	return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_COOLDOWN_MS;
}

/**
 * Floating install prompt: shown on the start page of every app start until
 * ManaWG is installed.
 * Dismissing hides it for two weeks. Browsers without a native prompt
 * (iOS, Firefox) get the manual steps from `InstallButton`. Reads the
 * `beforeinstallprompt` event from the global pub/sub module
 * (`@/shared/lib/pwa-install`) so it cannot race the `InstallButton` in the
 * settings.
 *
 * Implementation note: rendered as a normal div (not <dialog>): toggling the
 * `open` attribute on a native dialog flips `display:none` and breaks the
 * slide-in animation. The prompt sits above the BottomNav and respects the
 * iOS safe-area-bottom so it doesn't sit under the home-indicator bar.
 */
export function InstallPrompt() {
	const t = useTranslations('shell.installPrompt');
	const [event, setEvent] = useState<BeforeInstallEvent | null>(null);
	const [manual, setManual] = useState(false);
	const [hidden, setHidden] = useState(true);
	const pathname = usePathname() ?? '';
	// Apart from `hidden`: typing only holds the prompt back, a dismissal ends it.
	const [typing, setTyping] = useState(false);
	/** iOS delivers push only to the installed app; without push on the server nothing reminds. */
	const [neededForPush, setNeededForPush] = useState(false);
	// Every app start lands on a start page. Feature pages keep their composer
	// or primary action right above the BottomNav, where the prompt would sit.
	const onStartPage = pathname === '/' || /^\/wg\/[^/]+\/?$/.test(pathname);

	useEffect(() => {
		if (isAppInstalled() || dismissedRecently()) return;

		// Chromium fires beforeinstallprompt only while the app is not installed,
		// so there we wait for it. Other browsers can only install manually.
		setManual(!('onbeforeinstallprompt' in window));
		setNeededForPush(
			Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) && isIosLikeDevice(window.navigator),
		);
		const timer = window.setTimeout(() => setHidden(false), SHOW_DELAY_MS);

		const unsub = subscribeInstall((ev) => {
			setEvent(ev);
			if (!ev && isAppInstalled()) setHidden(true);
		});

		return () => {
			window.clearTimeout(timer);
			unsub();
		};
	}, []);

	// Retract the prompt while the user is in a composer or form field, so it never sits over
	// the input or its send button.
	useEffect(() => {
		let timer = 0;
		const check = () => {
			window.clearTimeout(timer);
			setTyping(isEditingTarget());
		};
		// Delayed on the way out: the card must not appear under a finger that just left the field
		// to tap the button below it.
		const checkLater = () => {
			window.clearTimeout(timer);
			timer = window.setTimeout(check, 300);
		};
		window.addEventListener('focusin', check);
		window.addEventListener('focusout', checkLater);
		return () => {
			window.removeEventListener('focusin', check);
			window.removeEventListener('focusout', checkLater);
			window.clearTimeout(timer);
		};
	}, []);

	// A field that leaves the page with a navigation does not report it in every browser.
	// biome-ignore lint/correctness/useExhaustiveDependencies: re-checked on every page change
	useEffect(() => setTyping(isEditingTarget()), [pathname]);

	const visible = !(hidden || typing || !onStartPage || (!event && !manual));
	// A toast lands on the same baseline above the nav. The prompt steps aside while one is
	// shown (invisible, not unmounted: it keeps its reserved room, so the page does not jump).
	const toastOpen = useHasToasts();
	const promptRef = useRef<HTMLDivElement>(null);
	const countedRef = useRef(false);
	// The prompt is fixed and covers the page end (legal links, last cards). While it is
	// shown, publish its height so the app frame reserves that room (see globals.css 1c).
	useLayoutEffect(() => {
		const el = promptRef.current;
		if (!visible || !el) return;
		const root = document.documentElement;
		const publish = () => {
			root.style.setProperty('--install-prompt-space', `${el.offsetHeight + PROMPT_GAP_PX}px`);
			// Without a height it still waits for the invitation card.
			if (countedRef.current || el.offsetHeight === 0) return;
			countedRef.current = true;
			posthog.capture('prompt_step', { prompt: 'install', step: 'shown' });
		};
		publish();
		const observer = new ResizeObserver(publish);
		observer.observe(el);
		return () => {
			observer.disconnect();
			root.style.removeProperty('--install-prompt-space');
		};
	}, [visible]);

	const dismiss = () => {
		// The focused button unmounts with the prompt; hand focus to the page instead of <body>.
		if (promptRef.current?.contains(document.activeElement))
			document.getElementById('main')?.focus({ preventScroll: true });
		setHidden(true);
		try {
			safeLocalStorage()?.setItem(DISMISSED_KEY, String(Date.now()));
		} catch {
			// Without storage the prompt simply returns on the next visit.
		}
	};

	const install = async () => {
		const result = await triggerInstall();
		if (result === 'unavailable') return;
		posthog.capture('prompt_step', { prompt: 'install', step: result });
		dismiss();
	};

	if (!visible) return null;

	return (
		<>
			{/* What scrolls by ends behind the card instead of showing up between it and the tab bar. */}
			<div
				aria-hidden
				className={cn(
					'pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[var(--app-frame-width)] animate-in fade-in duration-300',
					toastOpen && 'invisible',
					WAITS_FOR_INVITE,
				)}
				style={{
					height: 'calc(var(--app-nav-height, 5rem) + var(--install-prompt-space, 0px))',
					background: 'linear-gradient(to top, var(--background) calc(100% - 2.5rem), transparent)',
				}}
			/>
			<div
				ref={promptRef}
				data-install-prompt
				className={cn(
					'fixed inset-x-0 z-40 mx-auto w-[calc(100%-1.5rem)] max-w-[calc(var(--app-frame-width)-1.5rem)] animate-in fade-in slide-in-from-bottom-4 duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
					toastOpen && 'invisible',
					WAITS_FOR_INVITE,
				)}
				// Use the measured BottomNav height so wrapped labels and zoomed text leave room.
				style={{ bottom: `calc(var(--app-nav-height, 5rem) + ${PROMPT_GAP_PX}px)` }}
			>
				<section
					aria-live="polite"
					aria-label={t('label')}
					className="@container flex items-center gap-1 rounded-2xl bg-card p-[8px] shadow-[0_8px_30px_rgb(0_0_0/0.16)] dark:ring-1 dark:ring-foreground/10"
				>
					<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-2">
						{/* With enlarged text the button moves below; icon and words stay together. */}
						<div
							className={cn(
								'flex min-w-0 items-center gap-2.5',
								// The longer line needs more room before the button moves below.
								neededForPush ? 'flex-[1_1_12rem]' : 'flex-[1_1_7rem]',
							)}
						>
							{/* The icon exactly as it will sit on the home screen. */}
							{/* biome-ignore lint/performance/noImgElement: a small local file, already cached as the app icon */}
							<img src="/icon-192.png?v=6" alt="" className="size-[44px] shrink-0" />
							<div className="min-w-0 flex-1 leading-tight">
								<p className="text-sm font-semibold text-balance @min-[21.5rem]:whitespace-nowrap">
									{t('title')}
								</p>
								{/* The reason to install stays on the narrowest phones; the rest may go. */}
								<p
									className={cn(
										'text-meta text-muted-foreground',
										!neededForPush && 'hidden @min-[23rem]:block',
									)}
								>
									{t(neededForPush ? 'reminds' : 'description')}
								</p>
							</div>
						</div>
						{event ? (
							<Button type="button" onClick={install} className="shrink-0">
								{t('install')}
							</Button>
						) : (
							<InstallButton variant="primary" label={t('install')} className="shrink-0" />
						)}
					</div>
					<Button
						type="button"
						onClick={() => {
							posthog.capture('prompt_step', { prompt: 'install', step: 'dismissed' });
							dismiss();
						}}
						variant="ghost"
						size="icon-sm"
						aria-label={t('dismiss')}
						className="mt-[4px] size-[36px] shrink-0 self-start text-muted-foreground"
					>
						<CloseIcon aria-hidden="true" />
					</Button>
				</section>
			</div>
		</>
	);
}
