'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { boardThing } from '@/features/announcements/announcement-card-model';
import type { Appointment } from '@/features/announcements/appointment';
import { cn } from '@/shared/lib/cn';
import type { Announcement } from './announcement-types';
import { PostDate } from './PostDate';
import { PostImage } from './PostImage';
import { PostText } from './PostText';

/** Shrinks with the card, so a long word still fits on a narrow phone. */
export function postTextSize(text: string, featured: boolean): string {
	// One short sentence carries a post on its own, as on X or in a chat.
	if (!featured)
		return text.length <= 40
			? 'text-xl leading-snug font-semibold @max-[14rem]:text-lg'
			: 'text-base';
	if (text.length <= 80)
		return 'text-[length:clamp(1.125rem,8.6cqw,1.75rem)] leading-[1.18] font-bold tracking-[-0.032em]';
	if (text.length <= 180)
		return 'text-[length:clamp(1.125rem,7cqw,1.375rem)] leading-[1.25] font-bold tracking-[-0.025em]';
	return 'text-lg font-semibold';
}

/** Text (collapsible when long), date, picture and who takes care of it, all around our photo. */
export function AnnouncementBody({
	announcement,
	bodyText,
	appointment,
	actionSubject,
	featured,
	busy,
	children,
}: {
	announcement: Announcement;
	bodyText: string;
	appointment: Appointment | null;
	actionSubject: string;
	/** The pinned post at the top speaks louder: the shorter its text, the bigger the type. */
	featured: boolean;
	busy: boolean;
	/** Who takes care of it. */
	children: ReactNode;
}) {
	const t = useTranslations('pinboard.card');
	const thing = boardThing(announcement, bodyText);
	return (
		<div className="flow-root min-w-0 [&>*+*]:mt-2.5">
			{thing && (
				// With large text the words need the whole line.
				<span
					className={cn(
						'pointer-events-none float-right ml-3 flex items-center justify-center @max-[14rem]:hidden',
						featured ? 'size-28' : 'size-22',
					)}
				>
					<ThingPhoto
						thing={thing}
						box={featured ? 112 : 88}
						style={{ width: 'auto', height: 'auto' }}
						className="thing-shadow max-h-full max-w-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.25,1.6,0.5,1)] motion-safe:group-active/post:-rotate-6"
					/>
				</span>
			)}
			{bodyText && (
				<div className="mt-0!">
					<PostText
						id={`announcement-body-${announcement.id}`}
						text={bodyText}
						actionSubject={actionSubject}
						shortened="line-clamp-4"
						className={postTextSize(bodyText, featured)}
					/>
				</div>
			)}
			{appointment && <PostDate appointment={appointment} />}
			{announcement.imageUrl && (
				<PostImage url={announcement.imageUrl} actionSubject={actionSubject} className="max-h-80" />
			)}
			{children}
			{/* Screen readers only: a visible line would shift the action bar while typing. */}
			{busy && <output className="sr-only">{t('saving')}</output>}
		</div>
	);
}
