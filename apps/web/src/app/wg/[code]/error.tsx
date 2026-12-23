'use client';

import { useTranslations } from 'next-intl';
import { WgRouteErrorBoundary } from '@/components/wg/WgRouteErrorBoundary';

interface WgErrorProps {
	error: Error & { digest?: string };
	retry: () => void;
}

/** The start page of the flat failed; header and navigation around it still work. */
export default function WgError({ error, retry }: WgErrorProps) {
	const t = useTranslations('shell.errorPage');
	return (
		<WgRouteErrorBoundary
			error={error}
			retry={retry}
			boundary="wg-code"
			title={t('wgTitle')}
			body={t('wgBody')}
		/>
	);
}
