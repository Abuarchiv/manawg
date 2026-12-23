import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { Announcement } from './announcement-types';

const MAX_FACES = 3;

/** Who takes care of what the post asks for, the viewer as "you" at the end; nothing while nobody does. */
export function PostTakers({
	takers,
	currentMemberId,
	justTaken = false,
	className,
}: {
	takers: Announcement['takers'];
	currentMemberId: string;
	/** The viewer took this on just now: their face springs into the row. */
	justTaken?: boolean;
	className?: string | undefined;
}) {
	const t = useTranslations('pinboard.card');
	const locale = useLocale() as Locale;
	if (takers.length === 0) return null;
	const others = takers.filter((taker) => taker.memberId !== currentMemberId);
	const viewer = takers.filter((taker) => taker.memberId === currentMemberId);
	const withViewer = viewer.length > 0;
	const names = others.map((taker) => taker.name);
	// In the order of the names, and the viewer is never the one left out.
	const faces = [...others.slice(0, MAX_FACES - viewer.length), ...viewer];
	return (
		<p className={cn('flex min-w-0 items-center gap-2 text-sm text-muted-foreground', className)}>
			<span className="flex shrink-0 -space-x-1.5">
				{faces.map((taker) => (
					<MemberAvatar
						key={taker.memberId}
						name={taker.name}
						size={24}
						className={cn(
							'ring-2 ring-background group-data-featured/post:ring-yellow',
							justTaken && 'motion-safe:last:animate-story-check',
						)}
					/>
				))}
			</span>
			<span className="min-w-0 [overflow-wrap:anywhere]">
				{t(withViewer ? 'takersWithYou' : 'takers', {
					count: takers.length,
					names: listFormat(locale).format(withViewer ? [...names, t('you')] : names),
				})}
			</span>
		</p>
	);
}
