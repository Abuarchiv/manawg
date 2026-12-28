'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { Button, buttonVariants } from '@/components/ui/button';
import { captureException } from '@/core/infra/capture-client';
import { isChunkLoadError, reloadOnStaleChunk } from '@/core/infra/stale-chunk';
import posthog from '@/shared/lib/analytics';
import { SUPPORT_MAILTO } from '@/shared/lib/support-mailto';

export default function ErrorBoundary({
	error,
	retry,
}: {
	error: Error & { digest?: string };
	retry: () => void;
}) {
	const t = useTranslations('shell.errorPage');
	const mainRef = useRef<HTMLElement>(null);

	useEffect(() => {
		if (reloadOnStaleChunk(error)) return;
		posthog.capture('error_shown', { boundary: 'root' });
		captureException(error, { boundary: 'root' });
	}, [error]);

	// Focus was on the element that disappeared; without moving it, focus lands at the top of the page.
	useEffect(() => {
		mainRef.current?.focus();
	}, []);

	return (
		<EntryFrame
			mainRef={mainRef}
			title={t('somethingWrong')}
			description={t('tryAgainBody')}
			photo="lyre"
			tall
		>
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
			<div className="flex flex-col gap-2.5">
				<Button
					type="button"
					variant="plate"
					size="lg"
					onClick={() => (isChunkLoadError(error) ? window.location.reload() : retry())}
				>
					{t('tryAgain')}
				</Button>
				<Link href="/" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
					{t('toHome')}
				</Link>
				{SUPPORT_MAILTO && (
					<a href={SUPPORT_MAILTO} className={buttonVariants({ variant: 'quiet' })}>
						{t('report')}
					</a>
				)}
			</div>
		</EntryFrame>
	);
}
