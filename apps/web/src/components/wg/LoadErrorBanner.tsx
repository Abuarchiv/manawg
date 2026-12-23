'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { type Message, useMessage } from '@/shared/i18n/message';

interface LoadErrorBannerProps {
	message: string | Message;
	onRetry: () => void;
	/** Marks the button aria-disabled and shows a spinner while a reload is in flight. */
	busy: boolean;
	/** Accessible name that also says what is loaded, e.g. "Liste erneut laden". */
	retryLabel?: string | Message;
}

/**
 * Inline "loading failed" alert with a retry button. While a reload is in
 * flight the button stays focusable (aria-disabled) so keyboard focus is not lost.
 */
export function LoadErrorBanner({ message, onRetry, busy, retryLabel }: LoadErrorBannerProps) {
	const t = useMessage();
	const text = (value: string | Message) => (typeof value === 'string' ? value : t(value));
	return (
		<Alert
			role="alert"
			className="flex items-center gap-4 rounded-[1.75rem] py-4 pr-5 text-foreground"
		>
			<span
				aria-hidden
				className="flex size-16 shrink-0 items-center justify-center self-start rounded-full bg-rose"
			>
				<ThingPhoto thing="router" box={54} />
			</span>
			<div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
				<AlertDescription className="text-body font-semibold text-pretty text-current">
					{text(message)}
				</AlertDescription>
				<Button
					size="sm"
					type="button"
					// aria-disabled instead of disabled: a disabled button drops keyboard focus mid-retry.
					onClick={busy ? undefined : onRetry}
					aria-disabled={busy}
					aria-label={busy || !retryLabel ? undefined : text(retryLabel)}
					className="aria-disabled:pointer-events-none aria-disabled:opacity-60"
				>
					{busy && <Spinner aria-hidden />}
					{t({ key: busy ? 'common.loading' : 'common.reload' })}
				</Button>
			</div>
		</Alert>
	);
}
