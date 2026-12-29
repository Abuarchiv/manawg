import { useLocale } from 'next-intl';
import { useWg } from '@/components/wg/WgContextProvider';
import { relativeTimeMessage } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { dayLabel } from './day-label';

/** How long ago an entry was made; after a week its day. */
export function When({ timestamp, className }: { timestamp: string; className?: string }) {
	const { wg } = useWg();
	const locale = useLocale() as Locale;
	const message = useMessage();
	const ago = relativeTimeMessage(timestamp, Date.now(), locale);
	return (
		<time
			dateTime={timestamp}
			// A minute can pass between the server's HTML and the hydration.
			suppressHydrationWarning
			className={cn('shrink-0 text-meta text-muted-foreground', className)}
		>
			{ago.key === 'common.time.date' ? dayLabel(timestamp, locale, wg.timeZone) : message(ago)}
		</time>
	);
}
