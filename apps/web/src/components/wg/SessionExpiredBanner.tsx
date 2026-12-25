'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { StatusCard } from '@/components/wg/StatusCard';
import { usePublishHeight } from '@/components/wg/use-publish-height';
import { SESSION_EXPIRED_EVENT, SESSION_RESTORED_EVENT } from '@/core/infra/api-client';
import { cn } from '@/shared/lib/cn';

/**
 * Any request answered with "session expired" lands here, so every screen shows the same
 * explanation and one way back in, which returns to the page the visitor was on. A later
 * successful WG request (the session works again) hides it.
 */
export function SessionExpiredBanner() {
	const t = useTranslations('shell.sessionBanner');
	const [returnTo, setReturnTo] = useState<string | null>(null);

	useEffect(() => {
		function onExpired(): void {
			setReturnTo(`${window.location.pathname}${window.location.search}${window.location.hash}`);
		}
		function onRestored(): void {
			setReturnTo(null);
		}
		window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
		window.addEventListener(SESSION_RESTORED_EVENT, onRestored);
		return () => {
			window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
			window.removeEventListener(SESSION_RESTORED_EVENT, onRestored);
		};
	}, []);

	// Sticky chrome below (home header, settings tabs, chat frame) reads the banner's real
	// height from --session-banner-height, like the offline banner does for its own.
	const bannerRef = usePublishHeight('--session-banner-height');

	if (!returnTo) return null;
	return (
		<StatusCard
			ref={bannerRef}
			role="alert"
			data-session-banner
			className="top-[calc(env(safe-area-inset-top,0px)+var(--offline-banner-height,0px))]"
			thing="keys"
			title={t('title')}
			detail={t('detail')}
			action={
				<Link
					href={`/login?next=${encodeURIComponent(returnTo)}`}
					className={cn(buttonVariants(), 'shrink-0')}
				>
					{t('signIn')}
				</Link>
			}
		/>
	);
}
