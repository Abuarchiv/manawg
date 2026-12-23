'use client';

import { Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Notice that queued changes are waiting to sync; renders nothing while the offline queue is empty. */
export function OfflineQueueNotice({ queuedCount }: { queuedCount: number }) {
	const t = useTranslations('shell.offlineBanner');
	if (queuedCount <= 0) return null;
	return (
		<p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
			<Clock className="size-4 shrink-0" aria-hidden />
			{t('waiting', { count: queuedCount })}
		</p>
	);
}
