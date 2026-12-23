'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { captureException } from '@/core/infra/capture-client';
import { isChunkLoadError, reloadOnStaleChunk } from '@/core/infra/stale-chunk';
import { SUPPORT_MAILTO } from '@/shared/lib/support-mailto';

interface WgRouteErrorBoundaryProps {
	error: Error & { digest?: string };
	retry: () => void;
	/** Identifies the failing route in the error log — e.g. `wg-chat`, `wg-supplies`. */
	boundary: string;
	/** Heading shown to the user. */
	title: string;
	/** Supporting copy under the heading. */
	body: string;
	/** Target of the secondary button; defaults to the WG home of the current route. */
	homeHref?: string;
	/** Label of the secondary button. */
	homeLabel?: string;
}

/**
 * Shared error boundary used by every `/wg/[code]/<segment>/error.tsx`.
 *
 * Next.js App Router requires each segment to ship its own default-export
 * client `error.tsx`; this component lets them shrink to a small wrapper
 * that just passes the per-route copy + boundary name.
 */
export function WgRouteErrorBoundary({
	error,
	retry,
	boundary,
	title,
	body,
	homeHref,
	homeLabel,
}: WgRouteErrorBoundaryProps) {
	const t = useTranslations('shell.errorPage');
	const params = useParams<{ code: string }>();
	const code = params?.code ?? '';
	const rootRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (reloadOnStaleChunk(error)) return;
		captureException(error, { boundary });
	}, [error, boundary]);

	// Focus sat on the removed content; without moving it, focus falls back to the top of the page.
	useEffect(() => {
		rootRef.current?.focus();
	}, []);

	return (
		<div
			ref={rootRef}
			tabIndex={-1}
			className="flex w-full flex-col items-start gap-5 px-5 pt-4 pb-8 focus:outline-none"
		>
			<span
				aria-hidden
				className="flex size-34 items-center justify-center rounded-full bg-rose motion-safe:animate-in motion-safe:duration-300 motion-safe:zoom-in-90"
			>
				<ThingPhoto thing="router" box={116} />
			</span>
			<div className="flex w-full min-w-0 flex-col gap-1.5">
				<h1 className="text-[1.75rem] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance break-words hyphens-auto">
					{title}
				</h1>
				<p className="text-body text-pretty text-muted-foreground">{body}</p>
			</div>
			{process.env.NODE_ENV === 'development' && (
				// biome-ignore lint/a11y/useSemanticElements: <pre> must stay a preformatted block; role="region" names its scroll area.
				<pre
					// biome-ignore lint/a11y/noNoninteractiveTabindex: Scrollable error details must be focusable so keyboard users can scroll them.
					tabIndex={0}
					role="region"
					aria-label={t('details')}
					className="max-h-40 max-w-full overflow-auto rounded-xl bg-secondary px-4 py-3 text-xs"
				>
					{error.message}
				</pre>
			)}
			<div className="flex w-full flex-col gap-2.5">
				<Button
					type="button"
					size="lg"
					onClick={() => (isChunkLoadError(error) ? window.location.reload() : retry())}
				>
					{t('tryAgain')}
				</Button>
				<Link
					href={homeHref ?? `/wg/${code}`}
					className={buttonVariants({ variant: 'secondary', size: 'lg' })}
				>
					{homeLabel ?? t('overview')}
				</Link>
				{SUPPORT_MAILTO && (
					<a href={SUPPORT_MAILTO} className={buttonVariants({ variant: 'ghost' })}>
						{t('report')}
					</a>
				)}
			</div>
		</div>
	);
}
