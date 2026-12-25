'use client';

import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';

/** Placeholder while the session check runs, shaped like the content that replaces it. */
export function AuthCheckingSkeleton({ checkingSession }: { checkingSession: boolean }) {
	const t = useTranslations('entry.start');
	return (
		<output aria-live="polite" aria-label={t('authChecking')} className="flex flex-col gap-2.5">
			{!checkingSession && <Skeleton className="mb-2.5 h-19 w-full" />}
			<Skeleton className="h-13 w-full rounded-full" />
			<Skeleton className="h-13 w-full rounded-full" />
			<span className="sr-only">{t('authChecking')}</span>
		</output>
	);
}
