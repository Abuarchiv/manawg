import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { boardThing } from '@/features/announcements/announcement-card-model';
import type { Appointment } from '@/features/announcements/appointment';
import { cn } from '@/shared/lib/cn';
import { flyPhoto } from '@/shared/lib/photo-flight';
import type { Announcement } from './announcement-types';
import { PostAuthor, PostMeta } from './PostAuthor';
import { PostDate } from './PostDate';
import { PostImage } from './PostImage';
import { PostText } from './PostText';

interface ThreadPostProps {
	announcement: Announcement;
	bodyText: string;
	authorName: string;
	actionSubject: string;
}

/** The photo of the row on the board grows into the one of the sheet. */
function usePhotoFlight(id: string) {
	return useCallback(
		(frame: HTMLSpanElement | null) =>
			flyPhoto(
				document.getElementById(`announcement-${id}`)?.querySelector('img'),
				frame?.querySelector('img'),
			),
		[id],
	);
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
	const thing = boardThing(announcement, bodyText);
	const fly = usePhotoFlight(announcement.id);
	return (
		<button
			type="button"
			aria-expanded={false}
			aria-label={t('showPost', { subject: actionSubject })}
			onClick={onExpand}
			className="flex w-full min-w-0 items-center gap-3 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
		>
			<MemberAvatar name={authorName} size={42} className="self-start @max-[14rem]:hidden" />
			<span className="flex min-w-0 flex-1 flex-col">
				<span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
					<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">
						{authorName}
					</span>
					<PostMeta announcement={announcement} />
				</span>
				<span className="line-clamp-2 text-body leading-snug [overflow-wrap:anywhere]">
					{bodyText}
				</span>
			</span>
			{(thing || announcement.imageUrl) && (
				<span
					// A picture of somebody is cropped here and there, so it stays put.
					ref={thing ? fly : undefined}
					className="flex size-14 shrink-0 items-center justify-center @max-[14rem]:hidden"
				>
					{thing ? (
						<ThingPhoto
							thing={thing}
							box={56}
							style={{ width: 'auto', height: 'auto' }}
							className="max-h-full max-w-full"
						/>
					) : (
						// biome-ignore lint/performance/noImgElement: user-uploaded storage URL, next/image is not used for these
						<img
							src={announcement.imageUrl ?? ''}
							alt=""
							className="size-full rounded-xl object-cover"
						/>
					)}
				</span>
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
	flies,
}: ThreadPostProps & {
	appointment: Appointment | null;
	/** It opens with the sheet, so its photo comes from the row that was tapped. */
	flies: boolean;
}) {
	const thing = boardThing(announcement, bodyText);
	const fly = usePhotoFlight(announcement.id);
	return (
		<>
			{/* The photo hangs beside the name and the first lines; a longer text runs around it. */}
			<div className="flow-root">
				{thing && (
					<span
						ref={flies ? fly : undefined}
						className="float-right ml-3 flex h-30 max-w-[40%] items-center justify-center @max-[14rem]:hidden"
					>
						<ThingPhoto
							thing={thing}
							box={120}
							style={{ width: 'auto', height: 'auto' }}
							className="thing-shadow max-h-full max-w-full"
						/>
					</span>
				)}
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
