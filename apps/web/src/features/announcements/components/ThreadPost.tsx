import { useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { Appointment } from '@/features/announcements/appointment';
import { cn } from '@/shared/lib/cn';
import type { Announcement } from './announcement-types';
import { AuthorName, PostAuthor, PostMeta } from './PostAuthor';
import { PostDate } from './PostDate';
import { PostImage } from './PostImage';
import { PostText } from './PostText';

interface ThreadPostProps {
	announcement: Announcement;
	bodyText: string;
	authorName: string;
	actionSubject: string;
}

/** What the replies are about, in two lines; a tap shows all of it. */
export function ThreadPostSummary({
	announcement,
	bodyText,
	authorName,
	actionSubject,
	onExpand,
}: ThreadPostProps & { onExpand: () => void }) {
	const t = useTranslations('pinboard.thread');
	return (
		<button
			type="button"
			tabIndex={0}
			aria-expanded={false}
			aria-label={t('showPost', { subject: actionSubject })}
			onClick={onExpand}
			className="flex w-full min-w-0 items-center gap-3 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
		>
			<MemberAvatar name={authorName} size={40} className="self-start @max-[14rem]:hidden" />
			<span className="flex min-w-0 flex-1 flex-col">
				<span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
					<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">
						<AuthorName memberId={announcement.authorMemberId} name={authorName} />
					</span>
					<PostMeta announcement={announcement} />
				</span>
				<span className="line-clamp-2 text-body leading-snug [overflow-wrap:anywhere]">
					{bodyText}
				</span>
			</span>
			{announcement.imageUrl && (
				// biome-ignore lint/performance/noImgElement: user-uploaded storage URL, next/image is not used for these
				<img
					src={announcement.imageUrl}
					alt=""
					className="size-14 shrink-0 rounded-xl object-cover @max-[14rem]:hidden"
				/>
			)}
		</button>
	);
}

/** The whole post above its replies. */
export function ThreadPost({
	announcement,
	bodyText,
	appointment,
	authorName,
	actionSubject,
}: ThreadPostProps & {
	appointment: Appointment | null;
}) {
	return (
		<>
			<div className="flow-root">
				<PostAuthor announcement={announcement} name={authorName} />
				{bodyText && (
					<PostText
						id={`announcement-thread-body-${announcement.id}`}
						text={bodyText}
						actionSubject={actionSubject}
						className={cn(
							'mt-3',
							bodyText.length > 160 ? 'text-base' : 'text-lg leading-snug font-semibold',
						)}
					/>
				)}
			</div>
			{appointment && <PostDate appointment={appointment} />}
			{announcement.imageUrl && (
				<PostImage url={announcement.imageUrl} actionSubject={actionSubject} className="max-h-56" />
			)}
		</>
	);
}
