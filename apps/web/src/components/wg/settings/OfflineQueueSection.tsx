'use client';

import { useTranslations } from 'next-intl';
import { Group } from '@/components/wg/settings/rows';
import { UnsentList } from '@/components/wg/UnsentList';
import { useUnsent } from '@/components/wg/use-unsent';

/** What could not be sent yet; most people never have anything here. */
export function OfflineQueueSection(props: { shareCode: string; memberId: string }) {
	const t = useTranslations('offline.queue');
	const unsent = useUnsent(props.shareCode, props.memberId);
	if (unsent.entries.length === 0) return null;
	return (
		<Group title={t('title')}>
			<UnsentList {...props} unsent={unsent} />
		</Group>
	);
}
