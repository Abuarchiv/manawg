'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Headline, STAGE_COLUMN } from '@/components/entry/EntryStage';
import { StagePhoto } from '@/components/entry/StagePhoto';
import { Button, buttonVariants } from '@/components/ui/button';
import { Stage, StageSheet } from '@/components/wg/Stage';
import { captureException } from '@/core/infra/capture-client';
import { isChunkLoadError, reloadOnStaleChunk } from '@/core/infra/stale-chunk';
import { cn } from '@/shared/lib/cn';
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
}: WgRouteErrorBoundaryProps) {
	const t = useTranslations('shell.errorPage');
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
			className={cn(
				'min-h-[calc(100svh-env(safe-area-inset-top,0px)-var(--app-header-height,3.625rem)-var(--app-nav-height,5rem)-0.5rem)] focus:outline-none',
				STAGE_COLUMN,
			)}
		>
			<Stage className="@container flex-1 gap-2 pt-3">
				<Headline wide size={title}>
					{title}
				</Headline>
				<div className="relative min-h-44 flex-1 [container-type:size]">
					<StagePhoto
						picture="entry/router"
						className="bottom-[-3.5rem] left-1/2 -translate-x-1/2"
						style={{ height: 'min(22rem, 100cqh + 3rem, 86cqw)' }}
					/>
				</div>
			</Stage>
			<StageSheet className="gap-5">
				<p className="text-body text-pretty">{body}</p>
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
				<div className="flex flex-col gap-1">
					<Button
						type="button"
						size="lg"
						onClick={() => (isChunkLoadError(error) ? window.location.reload() : retry())}
					>
						{t('reload')}
					</Button>
					{SUPPORT_MAILTO && (
						<a href={SUPPORT_MAILTO} className={buttonVariants({ variant: 'ghost' })}>
							{t('report')}
						</a>
					)}
				</div>
			</StageSheet>
		</div>
	);
}
