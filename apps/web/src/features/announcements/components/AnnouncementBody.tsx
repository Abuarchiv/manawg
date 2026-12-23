'use client';

import { useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { postThing } from '@/shared/things/post-thing';
import type { Announcement } from './announcement-types';
import { PostImage } from './PostImage';
import { PostTakers } from './PostTakers';
import { PostText } from './PostText';

interface AnnouncementBodyProps {
	announcement: Announcement;
	bodyText: string;
	actionSubject: string;
	/** The pinned post at the top speaks louder: the shorter its text, the bigger the type. */
	featured: boolean;
	/** A button stands below on the right, where a tall photo would reach. */
	buttonBelow: boolean;
	busy: boolean;
	currentMemberId: string;
	/** The viewer took this on just now: their face springs into the row. */
	justTaken: boolean;
}

/** From this length on the text is taller than its photo and runs around it. */
const WRAP_FROM = 120;

/** Shrinks with the card, so a long word still fits on a narrow phone. */
export function postTextSize(text: string, featured: boolean): string {
	// One short sentence carries a post on its own, as on X or in a chat.
	if (!featured) return text.length <= 40 ? 'text-xl leading-snug font-semibold' : 'text-base';
	if (text.length <= 80)
		return 'text-[length:clamp(1.125rem,8.6cqw,1.75rem)] leading-[1.18] font-bold tracking-[-0.032em]';
	if (text.length <= 180)
		return 'text-[length:clamp(1.125rem,7cqw,1.375rem)] leading-[1.25] font-bold tracking-[-0.025em]';
	return 'text-lg font-semibold';
}

/** Text (collapsible when long), picture and who takes care of it. */
export function AnnouncementBody({
	announcement,
	bodyText,
	actionSubject,
	featured,
	buttonBelow,
	busy,
	currentMemberId,
	justTaken,
}: AnnouncementBodyProps) {
	const t = useTranslations('pinboard.card');
	// A picture of their own beats ours.
	const thing = announcement.imageUrl ? undefined : postThing(bodyText);
	const wraps = bodyText.length > WRAP_FROM;
	const beside = featured ? 'pr-[26%]' : 'pr-15';
	const photoStaysAbove = buttonBelow && announcement.takers.length === 0;
	return (
		<>
			{bodyText && (
				// The words alone set the height. The photo only takes width, and with large text not even
				// that: the words need the whole line then.
				<div
					className={cn(
						'relative min-w-0',
						thing && !wraps && [beside, '@max-[12rem]:pr-0'],
						thing && photoStaysAbove && 'min-h-14',
					)}
				>
					{thing && wraps && (
						<span
							aria-hidden
							className={cn(
								'float-right @max-[12rem]:hidden',
								featured ? 'h-36 w-[26%]' : 'h-24 w-15',
							)}
						/>
					)}
					<PostText
						id={`announcement-body-${announcement.id}`}
						text={bodyText}
						actionSubject={actionSubject}
						shortened="line-clamp-4"
						className={postTextSize(bodyText, featured)}
					/>
					{thing && (
						// Wider than the room it has: the edge of the card or of the screen crops it.
						<span
							className={cn(
								'pointer-events-none absolute flex items-start @max-[12rem]:hidden',
								featured
									? '-top-3 left-[calc(74%+0.75rem)] max-h-40 w-44'
									: 'top-0 left-[calc(100%-3.25rem)] max-h-26 w-32',
								photoStaysAbove
									? '-bottom-2'
									: [featured ? '-bottom-14' : '-bottom-10', '@max-[17rem]:-bottom-2'],
							)}
						>
							<ThingPhoto
								thing={thing}
								box={104}
								style={{ width: 'auto', height: 'auto' }}
								className="thing-shadow max-h-full max-w-full rotate-6 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.25,1.6,0.5,1)] motion-safe:group-active/post:-rotate-6"
							/>
						</span>
					)}
				</div>
			)}
			{announcement.imageUrl && (
				<PostImage url={announcement.imageUrl} actionSubject={actionSubject} className="max-h-80" />
			)}
			<PostTakers
				takers={announcement.takers}
				currentMemberId={currentMemberId}
				justTaken={justTaken}
				// The photo hangs into this line as well.
				className={thing && cn(beside, '@max-[17rem]:pr-0')}
			/>
			{/* Screen readers only: a visible line would shift the action bar while typing. */}
			{busy && <output className="sr-only">{t('saving')}</output>}
		</>
	);
}
