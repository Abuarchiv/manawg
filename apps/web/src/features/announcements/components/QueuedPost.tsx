import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import {
	needsManualOfflineResolution,
	readOfflineQueue,
	subscribeOfflineQueueChanges,
} from '@/core/offline/offline-client';
import { postTextSize } from './AnnouncementBody';
import { actionLabelSubject } from './action-label-subject';
import { PostText } from './PostText';

interface QueuedAnnouncement {
	id: string;
	content: string;
	withPhoto: boolean;
	/** Sending it again will not help; the card at the top of the page leads to the check. */
	stuck: boolean;
}

/** Posts the viewer wrote offline and that are not on the server yet, newest first. */
export function useQueuedPosts(shareCode: string, memberId: string): QueuedAnnouncement[] {
	const [posts, setPosts] = useState<QueuedAnnouncement[]>([]);
	useEffect(() => {
		const read = () =>
			setPosts(
				readOfflineQueue()
					.filter(
						(action) =>
							action.type === 'announcement.create' &&
							action.shareCode === shareCode &&
							action.memberId === memberId,
					)
					.map((action) => ({
						id: action.id,
						content: String(action.payload.content ?? ''),
						withPhoto: Boolean(action.payload.imageUrl),
						stuck: needsManualOfflineResolution(action),
					}))
					.reverse(),
			);
		read();
		return subscribeOfflineQueueChanges(read);
	}, [shareCode, memberId]);
	return posts;
}

/** A post on its way, at the place it will have on the board. */
export function QueuedPost({ post, name }: { post: QueuedAnnouncement; name: string }) {
	const t = useTranslations('pinboard.queued');
	const online = useOnlineStatus();
	return (
		<li id={`announcement-${post.id}`} className="min-w-0 scroll-mt-24 opacity-60">
			<div className="flex min-w-0 gap-3 px-5 py-3">
				<MemberAvatar name={name} size={48} />
				<div className="@container flex min-w-0 flex-1 flex-col gap-1">
					<p className="flex min-w-0 flex-wrap items-baseline gap-x-2">
						<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">{name}</span>
						<span className="text-meta text-muted-foreground">
							{t(post.stuck ? 'stuck' : online ? 'sending' : 'waiting')}
						</span>
					</p>
					<div>
						<PostText
							id={`announcement-body-${post.id}`}
							text={post.content}
							actionSubject={actionLabelSubject(post.content, '')}
							shortened="line-clamp-4"
							className={postTextSize(post.content)}
						/>
						{post.withPhoto && !post.stuck && <p className="mt-1 text-meta">{t('photo')}</p>}
					</div>
				</div>
			</div>
		</li>
	);
}
