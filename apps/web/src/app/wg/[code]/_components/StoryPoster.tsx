'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
	type ComponentProps,
	type CSSProperties,
	type ReactNode,
	useEffect,
	useState,
} from 'react';
import { Button } from '@/components/ui/button';
import { CloseIcon, PauseIcon, PlayIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { MemberStories } from '@/composition/stories';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { StoryPicture } from './StoryPicture';
import { decodePhotos, posterStyle } from './story-things';
import { When } from './When';

/** The story goes on without a photo that is still not there by then. */
const PHOTO_WAIT_MS = 1500;

const round = 'size-[44px] shrink-0 text-current hover:bg-white/30';

/**
 * All stories of one person, the current one on screen. The posters of the people before and after
 * lie next to it, so a swipe pulls in a finished picture; only the one in front runs.
 */
export function StoryPoster({
	person,
	shown,
	isMe,
	front,
	paused,
	onPause,
	onEnd,
	style,
	surface,
	reply,
}: {
	person: MemberStories;
	shown: number;
	isMe: boolean;
	front: boolean;
	paused: boolean;
	onPause: (paused: boolean) => void;
	onEnd: () => void;
	style: CSSProperties;
	/** What the picture listens to. */
	surface: ComponentProps<'div'>;
	reply: ReactNode;
}) {
	const locale = useLocale() as Locale;
	const t = useTranslations('home.stories');
	const story = person.stories[shown];
	const [ready, setReady] = useState<typeof story>(undefined);
	useEffect(() => {
		if (!story) return;
		let current = true;
		const show = () => {
			if (current) setReady(story);
		};
		const timer = setTimeout(show, PHOTO_WAIT_MS);
		void decodePhotos(story, locale).then(show);
		return () => {
			current = false;
			clearTimeout(timer);
		};
	}, [story, locale]);
	if (!story) return null;
	return (
		<div
			data-poster
			inert={!front}
			style={{ ...posterStyle(person.name), ...style }}
			className="story absolute inset-0 isolate flex flex-col overflow-clip pt-[env(safe-area-inset-top,0px)] transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.2,0.9,0.25,1)] group-data-dragging/story:transition-none motion-reduce:transition-none"
		>
			{/* Held down, the picture has the screen to itself. */}
			<div className="relative z-1 transition-opacity duration-150 group-data-held/story:opacity-0 group-data-held/story:delay-250">
				<div className="flex gap-1 px-[12px] pt-[12px]" aria-hidden>
					{person.stories.map((entry, index) => (
						<span
							key={`${entry.kind}:${entry.timestamp}`}
							className="h-[3px] flex-1 overflow-hidden rounded-full bg-current/25"
						>
							<span
								className={cn(
									'block h-full origin-left rounded-full bg-current',
									index > shown && 'scale-x-0',
									index === shown &&
										(front && ready === story
											? 'motion-safe:animate-story motion-safe:group-data-paused/story:[animation-play-state:paused]'
											: 'motion-safe:scale-x-0'),
								)}
								onAnimationEnd={onEnd}
							/>
						</span>
					))}
				</div>
				<div className="flex items-center pt-[12px] pr-[8px] pl-[16px]">
					<MemberAvatar
						name={person.name}
						size={40}
						className="mr-[10px] border-2 border-white/80"
					/>
					<p className="flex min-w-0 flex-1 flex-col leading-tight">
						<span className="truncate text-body font-bold">{isMe ? t('you') : person.name}</span>
						<When timestamp={story.timestamp} className="truncate text-current" />
					</p>
					<Button
						variant="ghost"
						size="icon"
						className={cn(round, 'motion-reduce:hidden')}
						aria-label={t(paused ? 'resume' : 'pause')}
						onClick={() => onPause(!paused)}
					>
						{paused ? (
							<PlayIcon className="size-[24px] fill-current" aria-hidden />
						) : (
							<PauseIcon className="size-[24px] fill-current" aria-hidden />
						)}
					</Button>
					<DialogPrimitive.Close
						render={
							<Button variant="ghost" size="icon" className={round} aria-label={t('close')} />
						}
					>
						<CloseIcon className="size-[24px]" aria-hidden />
					</DialogPrimitive.Close>
				</div>
			</div>
			{/* A size container: the picture measures itself against the room that is really left. */}
			<div
				{...surface}
				data-loading={ready !== story || undefined}
				className="flex min-h-0 flex-1 touch-none flex-col select-none [container-type:size] data-loading:**:[animation-play-state:paused]"
			>
				<StoryPicture key={shown} story={story} />
			</div>
			{/* With enlarged text the field takes the whole width and the way to the entry its own line. */}
			<div className="relative flex flex-wrap items-end gap-[8px] px-[16px] pt-[12px] pb-[calc(env(safe-area-inset-bottom,0px)+16px)] transition-opacity duration-150 group-data-held/story:opacity-0 group-data-held/story:delay-250">
				{reply}
				{/* A done chore leads to its next round, which is somebody else's turn. */}
				{story.href && story.kind !== 'chore' && (
					<Button
						nativeButton={false}
						size="lg"
						className="min-h-[52px] flex-auto bg-[#17181a] py-[6px] text-white hover:bg-[#17181a]/90"
						render={<Link href={story.href} />}
					>
						{t('view')}
					</Button>
				)}
			</div>
		</div>
	);
}
