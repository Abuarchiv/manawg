import { useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import type { AnnouncementComment } from './announcement-types';
import { AuthorName, PostTime } from './PostAuthor';
import { withLinks } from './PostText';

/** The latest reply right on the board, so a conversation is visible without opening it. */
export function LastReply({
	comment,
	className,
}: {
	comment: AnnouncementComment;
	className?: string;
}) {
	const tCommon = useTranslations('common');
	const name = comment.authorName || tCommon('unknownPerson');
	return (
		<div className={cn('flex min-w-0 items-start gap-3', className)}>
			<MemberAvatar name={comment.authorName || '?'} size={28} className="mx-1.5" />
			<div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
				<span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
					<span className="min-w-0 font-semibold [overflow-wrap:anywhere]">
						<AuthorName memberId={comment.memberId} name={name} />
					</span>
					<span className="text-xs text-muted-foreground">
						<PostTime at={comment.createdAt} />
					</span>
				</span>
				<span className="line-clamp-2 text-body [overflow-wrap:anywhere]">
					{withLinks(comment.content)}
				</span>
			</div>
		</div>
	);
}
