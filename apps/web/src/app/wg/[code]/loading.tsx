'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { StartSkeleton } from './_components/StartSkeleton';

// Uneven like real entries; also the keys.
const ROWS = ['w-1/2', 'w-2/3', 'w-2/5', 'w-3/5', 'w-1/3', 'w-7/12'] as const;

/** Stands in for the start page and for every WG page without a loading state of its own. */
export default function WgLoading() {
	const t = useTranslations('shell.loading');
	const isStart = useSelectedLayoutSegment() === null;
	if (isStart) return <StartSkeleton />;
	return (
		<output
			aria-live="polite"
			aria-busy="true"
			aria-label={t('wgPage')}
			className="mx-auto flex w-full max-w-[var(--app-frame-width)] flex-col gap-6 px-5 pt-3"
		>
			{ROWS.map((width) => (
				<span key={width} aria-hidden className="flex items-center gap-3.5">
					<Skeleton className="size-13 shrink-0 rounded-full" />
					<span className="flex min-w-0 flex-1 flex-col gap-2">
						<Skeleton className={`h-4 ${width}`} />
						<Skeleton className="h-3 w-1/4" />
					</span>
				</span>
			))}
		</output>
	);
}
