'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertIcon, CloseIcon, DoneIcon, InfoIcon } from '@/components/ui/icons';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { pushToast } from './toast-queue';

type ToastVariant = 'success' | 'error' | 'info';

/** A text button next to the message, e.g. "Undo". The toast closes once it is pressed. */
export interface ToastAction {
	label: string;
	onAction: () => void;
}

interface ToastOptions {
	action?: ToastAction;
	/** What the toast is about; a newer one about the same thing takes its place. */
	key?: string;
}

interface Toast extends ToastOptions {
	id: string;
	message: string;
	variant: ToastVariant;
	/** Fading out; removed from the store once the exit animation has run. */
	leaving?: boolean;
}

// WCAG 2.2.1: a toast must give enough time to read it. The auto-dismiss timer
// lives in ToastItem (not here) so it can pause while hovered or focused.
const TOAST_DURATION_MS = 4000;
// Errors are long sentences that say what to do next, and an action needs time to be found and
// pressed; touch users cannot hover to pause them.
const LONG_TOAST_DURATION_MS = 8000;
const TOAST_EXIT_MS = 150;

/** Module-level store: toasts survive route changes and any component may raise one. */
let toasts: Toast[] = [];
const listeners = new Set<() => void>();
const NO_TOASTS: Toast[] = [];

function setToasts(next: Toast[]): void {
	toasts = next;
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

// More than two stacked toasts cover the list and sit next to the FAB; the oldest non-error gives way.
const MAX_TOASTS = 2;

/** Returns a way to take the toast back, e.g. once its undo has nothing left to undo. */
function addToast(message: string, variant: ToastVariant, options: ToastOptions = {}): () => void {
	const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
	// The same message again restarts one toast (new id = fresh timer) instead of stacking copies.
	const rest = toasts.filter(
		(t) =>
			!(t.message === message && t.variant === variant) && !(options.key && t.key === options.key),
	);
	setToasts(pushToast(rest, { id, message, variant, ...options }, MAX_TOASTS));
	haptic(variant === 'error' ? 'heavy' : variant === 'success' ? 'medium' : 'light');
	return () => removeToast(id);
}

function removeToast(id: string): void {
	if (!toasts.some((t) => t.id === id && !t.leaving)) return;
	setToasts(toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
	setTimeout(() => setToasts(toasts.filter((t) => t.id !== id)), TOAST_EXIT_MS);
}

const toastApi = {
	success: (message: string, options?: ToastOptions) => addToast(message, 'success', options),
	error: (message: string, options?: ToastOptions) => addToast(message, 'error', options),
	info: (message: string, options?: ToastOptions) => addToast(message, 'info', options),
};

// A keyboard user cannot reach a toast at the end of the page within its few seconds, so a toast
// with an action takes focus when the last input was a key press.
let lastInputWasKeyboard = false;
if (typeof document !== 'undefined') {
	document.addEventListener('keydown', () => (lastInputWasKeyboard = true), true);
	document.addEventListener('pointerdown', () => (lastInputWasKeyboard = false), true);
}

/** True while any toast is on screen, so fixed bottom chrome can step aside. */
export function useHasToasts(): boolean {
	return useSyncExternalStore(
		subscribe,
		() => toasts.length > 0,
		() => false,
	);
}

/** Raising a toast does not subscribe the caller, so it never re-renders on toast changes. */
export function useToast() {
	return toastApi;
}

const variantIcons: Record<ToastVariant, typeof DoneIcon> = {
	success: DoneIcon,
	error: AlertIcon,
	info: InfoIcon,
};

function ToastItem({ toast }: { toast: Toast }) {
	const t = useTranslations('shell.ui');
	const Icon = variantIcons[toast.variant];
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const actionRef = useRef<HTMLDivElement>(null);
	const hasAction = toast.action !== undefined;

	// Keyboard users: focus the action, and hand focus back once the toast is gone.
	useEffect(() => {
		const button = actionRef.current?.querySelector('button');
		if (!hasAction || !lastInputWasKeyboard || !button) return;
		const returnTo = document.activeElement;
		button.focus({ preventScroll: true });
		return () => {
			const active = document.activeElement;
			if (active !== button && active !== document.body) return;
			// The element focus came from may be gone: a completed chore leaves its row, and WebKit
			// then reports the body as active without any blur. The page's <main> is the next best place.
			const usable =
				returnTo instanceof HTMLElement && returnTo.isConnected && returnTo !== document.body;
			(usable ? returnTo : document.getElementById('main'))?.focus({ preventScroll: true });
		};
	}, [hasAction]);

	const clearTimer = useCallback(() => {
		if (timerRef.current !== null) clearTimeout(timerRef.current);
	}, []);

	const scheduleTimer = useCallback(() => {
		clearTimer();
		timerRef.current = setTimeout(
			() => removeToast(toast.id),
			toast.variant === 'error' || toast.action ? LONG_TOAST_DURATION_MS : TOAST_DURATION_MS,
		);
	}, [clearTimer, toast.id, toast.variant, toast.action]);

	useEffect(() => {
		if (toast.leaving) return;
		scheduleTimer();
		return clearTimer;
	}, [scheduleTimer, clearTimer, toast.leaving]);

	return (
		<Alert
			variant={toast.variant === 'error' ? 'destructive' : 'default'}
			// Non-errors keep Alert's polite role=status; errors interrupt as alerts.
			role={toast.variant === 'error' ? 'alert' : undefined}
			className={cn(
				'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-3xl py-1.5 pr-1.5 pl-4 shadow-float',
				toast.variant === 'error'
					? 'bg-popover text-destructive-text'
					: 'bg-primary text-primary-foreground *:data-[slot=alert-description]:text-primary-foreground [&_button]:hover:bg-primary-foreground/10 [&_button]:hover:text-primary-foreground',
			)}
			// Mouse only: a tap fires emulated mouseenter but mouseleave comes after the next tap
			// elsewhere, which would pin the toast on touch screens.
			onPointerEnter={(e) => e.pointerType === 'mouse' && clearTimer()}
			onPointerLeave={(e) => e.pointerType === 'mouse' && scheduleTimer()}
			onFocus={clearTimer}
			onBlur={scheduleTimer}
		>
			<Icon className="shrink-0" aria-hidden="true" />
			<AlertDescription
				// With an action the message keeps a readable width; narrow screens move the buttons below it.
				className={cn(
					'min-w-[10ch] flex-1 wrap-break-word',
					toast.action ? 'basis-[13ch]' : 'basis-[10ch]',
				)}
			>
				{toast.message}
			</AlertDescription>
			{/* Action and dismiss wrap together, so a narrow toast never strands the close button. */}
			<div
				ref={actionRef}
				className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1"
			>
				{toast.action && (
					<Button
						type="button"
						onClick={() => {
							toast.action?.onAction();
							removeToast(toast.id);
						}}
						variant="ghost"
						className="font-semibold"
					>
						{toast.action.label}
					</Button>
				)}
				<Button
					type="button"
					onClick={() => removeToast(toast.id)}
					variant="ghost"
					size="icon"
					className="size-11"
					aria-label={t('dismissToast')}
				>
					<CloseIcon aria-hidden="true" />
				</Button>
			</div>
		</Alert>
	);
}

export function ToastContainer() {
	const t = useTranslations('shell.ui');
	const current = useSyncExternalStore(
		subscribe,
		() => toasts,
		() => NO_TOASTS,
	);

	return (
		// biome-ignore lint/a11y/useSemanticElements: role="region" names the fixed toast stack; <section> would add another landmark.
		<div
			data-toast-stack
			className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--app-nav-height,5rem)+0.5rem+var(--thumb-action-space,0px))] z-50 mx-auto flex max-h-[60svh] w-full max-w-[var(--app-frame-width)] -mb-6 flex-col-reverse gap-2 overflow-y-auto overscroll-contain px-4 pt-6 pb-6"
			aria-label={t('toasts')}
			// Mounted while empty: a live region that appears together with its content is often not announced.
			aria-live="polite"
			role="region"
		>
			{/* Newest first in the DOM = lowest on screen, so a stack taller than the cap scrolls away from the newest. */}
			{[...current].reverse().map((toast) => (
				<div
					key={toast.id}
					className={
						toast.leaving
							? 'pointer-events-none motion-safe:animate-out motion-safe:fade-out-0 motion-safe:fill-mode-forwards motion-safe:duration-150'
							: 'pointer-events-auto motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200'
					}
				>
					<ToastItem toast={toast} />
				</div>
			))}
		</div>
	);
}
