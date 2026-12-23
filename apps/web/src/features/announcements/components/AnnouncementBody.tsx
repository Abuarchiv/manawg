'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Appointment } from '@/features/announcements/appointment';
import type { Announcement } from './announcement-types';
import { PostDate } from './PostDate';
import { PostImage } from './PostImage';
import { PostText } from './PostText';

/** Shrinks with the card, so a long word still fits on a narrow phone. */
export function postTextSize(text: string, featured: boolean): string {
	// One short sentence carries a post on its own, as on X or in a chat.
	if (!featured) return text.length <= 40 ? 'text-lg leading-snug font-semibold' : 'text-base';
	if (text.length <= 80)
		return 'text-[length:clamp(1.125rem,8.6cqw,1.75rem)] leading-[1.18] font-bold tracking-[-0.032em]';
	if (text.length <= 180)
		return 'text-[length:clamp(1.125rem,7cqw,1.375rem)] leading-[1.25] font-bold tracking-[-0.025em]';
	return 'text-lg font-semibold';
}

/** Text (collapsible when long), date, picture and who takes care of it. */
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
	return (
		<div className="flow-root min-w-0 [&>*+*]:mt-2">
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
