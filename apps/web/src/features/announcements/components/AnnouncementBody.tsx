'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Appointment } from '@/features/announcements/appointment';
import type { Announcement } from './announcement-types';
import { PostDate } from './PostDate';
import { PostImage } from './PostImage';
import { PostText } from './PostText';

/** A short post is set a little larger. */
export function postTextSize(text: string): string {
	return text.length <= 90 ? 'text-lg' : 'text-body';
}

/** Text (collapsible when long), date, picture and who takes care of it. */
export function AnnouncementBody({
	announcement,
	bodyText,
	appointment,
	actionSubject,
	busy,
	children,
}: {
	announcement: Announcement;
	bodyText: string;
	appointment: Appointment | null;
	actionSubject: string;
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
						className={postTextSize(bodyText)}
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
