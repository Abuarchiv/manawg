'use client';

import { EntryStage, Headline, STAGE_COLUMN } from '@/components/entry/EntryStage';
import { Button, buttonVariants } from '@/components/ui/button';
import { StageSheet } from '@/components/wg/Stage';
import { captureException } from '@/core/infra/capture-client';
import { isChunkLoadError, reloadOnStaleChunk } from '@/core/infra/stale-chunk';
import { htmlLang, isLocale, LOCALE_COOKIE, type Locale } from '@/shared/i18n/locale';
import { STANDALONE } from '@/shared/i18n/standalone';
import posthog from '@/shared/lib/analytics';
import { cn } from '@/shared/lib/cn';
import { SUPPORT_MAILTO } from '@/shared/lib/support-mailto';
import { applyStoredTheme, THEME_BOOTSTRAP_SCRIPT } from '@/shared/lib/theme';
import '@/shared/globals.css';
import { type CSSProperties, useEffect, useLayoutEffect, useSyncExternalStore } from 'react';

function readLocale(): Locale {
	const lang = document.documentElement.lang.toLowerCase().split('-')[0];
	if (isLocale(lang) && lang !== 'de') return lang;
	const stored = document.cookie
		.split('; ')
		.find((entry) => entry.startsWith(`${LOCALE_COOKIE}=`))
		?.slice(LOCALE_COOKIE.length + 1);
	return isLocale(stored) ? stored : 'de';
}

/** The root layout loads the app font; without it the font stack starts at the system font. */
const SYSTEM_FONT = {
	'--font-mona': 'ui-sans-serif',
	'--font-mona-ext': 'system-ui',
} as CSSProperties;

const subscribeNever = () => () => {};

export default function GlobalError({
	error,
	retry,
}: {
	error: Error & { digest?: string };
	retry: () => void;
}) {
	// The server pass renders German; the client picks the reader's language right after hydration.
	const locale = useSyncExternalStore(subscribeNever, readLocale, () => 'de' as const);
	const copy = STANDALONE[locale].errorPage;
	// The head script only runs on a server render; a client-rendered error page needs this
	// before paint so dark devices do not flash white.
	useLayoutEffect(applyStoredTheme, []);
	useEffect(() => {
		if (reloadOnStaleChunk(error)) return;
		posthog.capture('error_shown', { boundary: 'global' });
		captureException(error, { boundary: 'global' });
	}, [error]);

	return (
		<html lang={htmlLang(locale)} style={SYSTEM_FONT} suppressHydrationWarning>
			<head>
				{/* biome-ignore lint/security/noDangerouslySetInnerHtml: static constant, no dynamic data */}
				<script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
			</head>
			<body className="min-h-[100dvh] bg-background text-foreground antialiased">
				<main
					data-app-frame
					className={cn(
						'relative mx-auto min-h-svh w-full max-w-(--app-frame-width) overflow-x-clip',
						STAGE_COLUMN,
					)}
				>
					<EntryStage photo="lyre" tall>
						<Headline wide size={copy.somethingWrong}>
							{copy.somethingWrong}
						</Headline>
					</EntryStage>
					<StageSheet className="gap-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
						<div className="flex flex-col gap-2.5">
							<Button
								type="button"
								variant="plate"
								size="lg"
								onClick={() => (isChunkLoadError(error) ? window.location.reload() : retry())}
							>
								{copy.tryAgain}
							</Button>
							{/* No next/link: this error sits above the root layout, so only a hard page load helps. */}
							<a href="/" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
								{copy.toHome}
							</a>
							{SUPPORT_MAILTO && (
								<a href={SUPPORT_MAILTO} className={buttonVariants({ variant: 'quiet' })}>
									{copy.report}
								</a>
							)}
						</div>
					</StageSheet>
				</main>
			</body>
		</html>
	);
}
