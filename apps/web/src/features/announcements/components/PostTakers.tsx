import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { PostReactionProps } from './AnnouncementActions';
import type { Announcement } from './announcement-types';

const MAX_FACES = 3;

/** Who takes care of what the post asks for, the viewer as "you" at the end; nothing while nobody does. */
export function PostTakers({
	takers,
	currentMemberId,
	take,
	className,
}: {
	takers: Announcement['takers'];
	currentMemberId: string;
	/** The viewer's own part in it; the line offers the way back. */
	take: PostReactionProps;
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
		// Below the photo, so the names and the way back share one line.
		<div
			className={cn('clear-right flex min-w-0 flex-wrap items-center gap-x-2 text-sm', className)}
		>
			<span className="flex min-w-0 items-center gap-x-2 @max-[14rem]:flex-wrap">
				<span className="flex shrink-0 -space-x-2">
					{faces.map((taker) => (
						<MemberAvatar
							key={taker.memberId}
							name={taker.name}
							size={32}
							className={cn(
								'ring-2 ring-background group-data-field/post:ring-(--ground)',
								// Taken on just now: the face springs into the line.
								withViewer &&
									take.touched &&
									'motion-safe:last:animate-in motion-safe:last:zoom-in-0 motion-safe:last:duration-250 motion-safe:last:ease-[cubic-bezier(0.25,1.6,0.5,1)]',
							)}
						/>
					))}
				</span>
				<span className="min-w-0 font-semibold [overflow-wrap:anywhere]">
					{t(withViewer ? 'takersWithYou' : 'takers', {
						count: takers.length,
						names: listFormat(locale).format(withViewer ? [...names, t('you')] : names),
					})}
				</span>
			</span>
			{withViewer && (
				<Button
					variant="ghost"
					size="sm"
					data-take={take.announcement.id}
					// Above the surface that opens the replies.
					className="relative px-2 text-sm font-medium text-muted-foreground aria-disabled:opacity-50"
					aria-disabled={take.pending || take.offline || undefined}
					onClick={() => take.onReact('take')}
					aria-label={t('untakeAria', { subject: take.actionSubject })}
				>
					{take.pending && <Spinner data-icon="inline-start" aria-hidden />}
					{t('untake')}
				</Button>
			)}
		</div>
	);
}
