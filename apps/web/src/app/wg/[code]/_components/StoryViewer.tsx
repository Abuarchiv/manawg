'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { Pause, Play, X } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { MemberStories } from '@/composition/stories';
import { relativeTimeMessage } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { onVisibleArea, visibleArea } from '@/shared/lib/visible-area';
import { StoryPicture } from './StoryPicture';
import { StoryReply } from './StoryReply';
import type { OpenStory } from './StoryTray';
import { posterStyle } from './story-things';

const SWIPE_PX = 56;
const TAP_MS = 350;

/**
 * Full-screen stories: tap right or left for the next or previous entry, hold to pause, swipe
 * sideways to change the person, swipe down to leave. Arrow keys and Escape do the same.
 */
export function StoryViewer({
	people,
	start,
	currentMemberId,
	onSeen,
	onClosed,
}: {
	people: MemberStories[];
	start: OpenStory;
	currentMemberId: string;
	onSeen: (memberId: string, timestamp: string) => void;
	onClosed: () => void;
}) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const [open, setOpen] = useState(true);
	const [at, setAt] = useState({ member: start.member, story: start.story });
	const [held, setHeld] = useState(false);
	const [writing, setWriting] = useState(false);
	const [paused, setPaused] = useState(false);
	const press = useRef<{ x: number; y: number; time: number } | null>(null);
	const popup = useRef<HTMLDivElement>(null);
	const person = people[at.member];
	const story = person?.stories[at.story];
	const memberId = person?.memberId;
	const timestamp = story?.timestamp;

	useEffect(() => {
		if (memberId && timestamp) onSeen(memberId, timestamp);
	}, [memberId, timestamp, onSeen]);
	const ground = story && posterStyle(story.kind).backgroundColor;
	useEffect(() => {
		if (ground) document.documentElement.style.setProperty('--story-ground', ground);
	}, [ground]);

	// Above the keyboard the story keeps its names and its picture; both would slide out of view.
	useEffect(
		() =>
			onVisibleArea(() => {
				const { top, height } = visibleArea();
				if (popup.current)
					Object.assign(popup.current.style, { top: `${top}px`, height: `${height}px` });
			}),
		[],
	);

	if (!person || !story) return null;
	const isMe = person.memberId === currentMemberId;

	function changePerson(step: 1 | -1) {
		const next = at.member + step;
		if (next < 0) return setAt({ member: 0, story: 0 });
		if (next >= people.length) return setOpen(false);
		setAt({ member: next, story: 0 });
	}
	function changeStory(step: 1 | -1) {
		const next = at.story + step;
		if (person?.stories[next]) return setAt({ ...at, story: next });
		changePerson(step);
	}
	/** Pulled down, the story follows the finger and shrinks; `null` hands it back to its styles. */
	function pull(dy: number | null) {
		if (!popup.current) return;
		popup.current.style.transition = dy === null ? '' : 'none';
		popup.current.style.transform =
			dy === null ? '' : `translateY(${dy}px) scale(${1 - Math.min(dy / 2000, 0.15)})`;
		popup.current.style.borderRadius = dy === null ? '' : `${Math.min(dy / 3, 32)}px`;
	}
	function release(event: PointerEvent) {
		const from = press.current;
		press.current = null;
		setHeld(false);
		pull(null);
		if (!from) return;
		const dx = event.clientX - from.x;
		const dy = event.clientY - from.y;
		if (dy > SWIPE_PX && dy > Math.abs(dx)) return setOpen(false);
		if (Math.abs(dx) > SWIPE_PX) return changePerson(dx < 0 ? 1 : -1);
		if (event.timeStamp - from.time > TAP_MS) return;
		const box = event.currentTarget.getBoundingClientRect();
		changeStory(event.clientX - box.left < box.width * 0.32 ? -1 : 1);
	}

	return (
		<Dialog
			open={open}
			onOpenChange={(next, details) => {
				// The first Escape only leaves the field, so the words in it are not lost.
				// Asked by the event: the key is reported twice, the second time with the focus moved.
				if (details.reason === 'escape-key' && details.event.target instanceof HTMLInputElement) {
					details.cancel();
					// Otherwise a browser with close watchers closes the story on its own.
					details.event.preventDefault();
					popup.current?.focus();
					return;
				}
				setOpen(next);
			}}
			onOpenChangeComplete={(isOpen) => {
				if (!isOpen) onClosed();
			}}
		>
			<DialogPrimitive.Portal>
				{/* One layer below the notices: whether a reply was sent has to show on top of the story. */}
				<DialogPrimitive.Backdrop className="fixed inset-0 z-49 bg-black transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
				<DialogPrimitive.Popup
					ref={popup}
					finalFocus={() => start.trigger}
					data-paused={held || writing || paused || undefined}
					style={{ ...posterStyle(story.kind), transformOrigin: start.origin }}
					className="story group/story fixed inset-y-0 left-1/2 z-49 -ml-[calc(min(100vw,var(--app-frame-width))/2)] flex w-[min(100vw,var(--app-frame-width))] flex-col overflow-hidden pt-[env(safe-area-inset-top,0px)] outline-none transition-[transform,opacity,border-radius,background-color] duration-300 ease-[cubic-bezier(0.2,0.9,0.25,1)] data-ending-style:scale-[0.12] data-ending-style:rounded-[50%] data-ending-style:opacity-0 data-starting-style:scale-[0.12] data-starting-style:rounded-[50%] data-starting-style:opacity-0 motion-reduce:transition-none"
					onKeyDown={(event) => {
						if (event.target instanceof HTMLInputElement) return;
						if (event.key === 'ArrowRight') changeStory(1);
						if (event.key === 'ArrowLeft') changeStory(-1);
					}}
				>
					{/* Safari colours its bars after what is fixed at the edges and keeps the first colour it
					    saw for an element, so every ground brings strips of its own. */}
					{['top-0', 'bottom-0'].map((edge) => (
						<span
							key={`${edge}:${story.kind}`}
							aria-hidden
							className={cn('pointer-events-none fixed inset-x-0 h-1.5', edge)}
							style={posterStyle(story.kind)}
						/>
					))}
					<div className="flex gap-1 px-3 pt-3" aria-hidden>
						{person.stories.map((entry, index) => (
							<span
								key={`${entry.kind}:${entry.timestamp}`}
								className="h-[3px] flex-1 overflow-hidden rounded-full bg-current/25"
							>
								<span
									className={cn(
										'block h-full origin-left rounded-full bg-current',
										index > at.story && 'scale-x-0',
										index === at.story &&
											'motion-safe:animate-story motion-safe:group-data-paused/story:[animation-play-state:paused]',
									)}
									onAnimationEnd={() => changeStory(1)}
								/>
							</span>
						))}
					</div>
					<div className="flex items-center gap-3 px-4 pt-3">
						<MemberAvatar name={person.name} size={40} className="border-2 border-white/80" />
						<DialogPrimitive.Title className="min-w-0 truncate text-body font-bold">
							{isMe ? t('you') : person.name}
						</DialogPrimitive.Title>
						<time dateTime={story.timestamp} className="shrink-0 text-sm">
							{message(relativeTimeMessage(story.timestamp, Date.now(), locale))}
						</time>
						<Button
							variant="ghost"
							size="icon"
							className="ml-auto size-11 text-current hover:bg-white/30 motion-reduce:hidden"
							aria-label={t(paused ? 'resume' : 'pause')}
							onClick={() => setPaused(!paused)}
						>
							{paused ? (
								<Play className="size-6 fill-current" aria-hidden />
							) : (
								<Pause className="size-6 fill-current" strokeWidth={1} aria-hidden />
							)}
						</Button>
						<DialogPrimitive.Close
							render={
								<Button
									variant="ghost"
									size="icon"
									className="-ml-2 size-11 motion-reduce:ml-auto text-current hover:bg-white/30"
									aria-label={t('close')}
								/>
							}
						>
							<X className="size-6" aria-hidden />
						</DialogPrimitive.Close>
					</div>
					{/* A touch surface on top of the two buttons and the arrow keys. */}
					<div
						className="relative flex min-h-0 flex-1 touch-none flex-col select-none"
						onPointerDown={(event) => {
							if (!event.isPrimary || (event.target as Element).closest('button,a')) return;
							press.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
							setHeld(true);
						}}
						onPointerMove={(event) => {
							const from = press.current;
							if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
							const dy = event.clientY - from.y;
							if (dy > 10 && dy > Math.abs(event.clientX - from.x)) pull(dy);
						}}
						onPointerUp={release}
						onPointerCancel={() => {
							press.current = null;
							setHeld(false);
							pull(null);
						}}
					>
						{/* A size container: the picture measures itself against the room that is really left. */}
						<div aria-live="polite" className="flex min-h-0 flex-1 flex-col [container-type:size]">
							<StoryPicture key={`${at.member}:${at.story}`} story={story} />
						</div>
						<button type="button" className="sr-only" onClick={() => changeStory(-1)}>
							{t('previous')}
						</button>
						<button type="button" className="sr-only" onClick={() => changeStory(1)}>
							{t('next')}
						</button>
					</div>
					<div className="relative flex items-center gap-2 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
						{!isMe && (
							<StoryReply
								key={`${at.member}:${at.story}`}
								story={story}
								onWriting={setWriting}
								onSent={() => popup.current?.focus()}
							/>
						)}
						{story.href && (
							<Button
								nativeButton={false}
								size="lg"
								className={cn('bg-[#17181a] text-white hover:bg-[#17181a]/90', isMe && 'flex-1')}
								render={<Link href={story.href} />}
							>
								{t('view')}
							</Button>
						)}
					</div>
				</DialogPrimitive.Popup>
			</DialogPrimitive.Portal>
		</Dialog>
	);
}
