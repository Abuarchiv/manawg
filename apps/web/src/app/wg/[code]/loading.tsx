'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { SkeletonRows } from '@/components/wg/SkeletonRows';
import { StartSkeleton } from './_components/StartSkeleton';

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
			<SkeletonRows />
		</output>
	);
}
