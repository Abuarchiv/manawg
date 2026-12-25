'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { useLocale, useTranslations } from 'next-intl';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import type { MemberStories } from '@/composition/stories';
import type { Locale } from '@/shared/i18n/locale';
import { onVisibleArea, visibleArea } from '@/shared/lib/visible-area';
import type { Replies } from '../_hooks/use-replies';
import { StoryPoster } from './StoryPoster';
import { StoryReply } from './StoryReply';
import { decodePhotos, posterStyle } from './story-things';

const SWIPE_PX = 56;
/** From here on a finger is on its way somewhere instead of just holding. */
const DRAG_PX = 10;
const TAP_MS = 350;

const ignore = () => {};

export interface OpenStory {
	member: number;
	/** For every person the story to begin with. */
	shown: number[];
	/** Where the finger was, so the viewer grows out of the avatar. */
	origin: string;
	/** Gets the focus back; Safari does not focus a button on tap, so it has to be named. */
	trigger: HTMLElement;
}

/**
 * Full-screen stories: tap right or left for the next or previous entry, hold to pause, swipe
 * sideways to change the person, swipe down to leave. Arrow keys and Escape do the same.
 */
export function StoryViewer({
	people: current,
	start,
	currentMemberId,
	replies,
	onSeen,
	onClosed,
}: {
	people: MemberStories[];
	start: OpenStory;
	currentMemberId: string;
	replies: Replies;
	onSeen: (memberId: string, timestamp: string) => void;
	onClosed: () => void;
}) {
	const locale = useLocale() as Locale;
	const t = useTranslations('home.stories');
	const [open, setOpen] = useState(true);
	// What comes in meanwhile would move the story away under the finger; it is there next time.
	const [people] = useState(current);
	const [member, setMember] = useState(start.member);
	const [shown, setShown] = useState(start.shown);
	const [held, setHeld] = useState(false);
	const [dragging, setDragging] = useState(false);
	const [writing, setWriting] = useState(false);
	const [paused, setPaused] = useState(false);
	const press = useRef<{ x: number; y: number; time: number; axis?: 'x' | 'y' } | null>(null);
	const popup = useRef<HTMLDivElement>(null);
	const backdrop = useRef<HTMLDivElement>(null);
	const person = people[member];
	const at = shown[member] ?? 0;
	const story = person?.stories[at];

	useEffect(() => {
		if (person && story) onSeen(person.memberId, story.timestamp);
	}, [person, story, onSeen]);
	useEffect(() => {
		if (!person) return;
		const { backgroundColor = '' } = posterStyle(person.name);
		document.documentElement.style.setProperty('--story-ground', backgroundColor);
	}, [person]);
	// The people next door are mounted already; of this one the next picture gets ready.
	useEffect(() => {
		const next = person?.stories[at + 1];
		if (next) void decodePhotos(next, locale);
	}, [person, at, locale]);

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

	function changePerson(step: 1 | -1) {
		const next = member + step;
		if (next < 0) return;
		if (next >= people.length) return setOpen(false);
		// The poster that leaves takes its buttons along; the arrow keys go on from the dialog.
		if (document.activeElement?.closest('[data-poster]'))
			popup.current?.focus({ preventScroll: true });
		setMember(next);
	}
	function changeStory(step: 1 | -1) {
		if (person?.stories[at + step])
			setShown((all) => all.map((index, of) => (of === member ? at + step : index)));
		else changePerson(step);
	}

	/** The posters follow the finger sideways; past the first person they only give way a little. */
	function drag(dx: number) {
		const loose = dx > 0 && member === 0 ? dx / 4 : dx;
		popup.current?.style.setProperty('--drag', `${loose}px`);
	}
	/** Pulled down, the story shrinks and lets the page behind through; `null` hands it back. */
	function pull(dy: number | null) {
		if (!popup.current || !backdrop.current) return;
		const styles = [popup.current.style, backdrop.current.style];
		for (const style of styles) style.transition = dy === null ? '' : 'none';
		popup.current.style.transform =
			dy === null ? '' : `translateY(${dy}px) scale(${1 - Math.min(dy / 2000, 0.15)})`;
		popup.current.style.borderRadius = dy === null ? '' : `${Math.min(dy / 3, 32)}px`;
		backdrop.current.style.opacity = dy === null ? '' : `${Math.max(1 - dy / 450, 0.15)}`;
	}
	function letGo() {
		press.current = null;
		setHeld(false);
		setDragging(false);
		drag(0);
		pull(null);
	}
	function move(event: PointerEvent) {
		const from = press.current;
		if (!from) return;
		const dx = event.clientX - from.x;
		const dy = event.clientY - from.y;
		if (!from.axis && Math.hypot(dx, dy) > DRAG_PX) {
			from.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
			setDragging(true);
		}
		if (!from.axis || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		if (from.axis === 'x') drag(dx);
		else pull(Math.max(dy, 0));
	}
	function release(event: PointerEvent) {
		const from = press.current;
		letGo();
		if (!from) return;
		const dx = event.clientX - from.x;
		if (from.axis === 'y') {
			if (event.clientY - from.y > SWIPE_PX) setOpen(false);
			return;
		}
		if (from.axis === 'x') {
			if (Math.abs(dx) > SWIPE_PX) changePerson(dx < 0 ? 1 : -1);
			return;
		}
		if (event.timeStamp - from.time > TAP_MS) return;
		const box = event.currentTarget.getBoundingClientRect();
		changeStory(event.clientX - box.left < box.width * 0.32 ? -1 : 1);
	}

	const nameOf = (of: MemberStories) => (of.memberId === currentMemberId ? t('you') : of.name);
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
				{/* One layer below the notices, which have to show on top of the story. */}
				<DialogPrimitive.Backdrop
					ref={backdrop}
					className="fixed inset-0 z-49 bg-black transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0"
				/>
				<DialogPrimitive.Popup
					ref={popup}
					aria-label={nameOf(person)}
					finalFocus={() => start.trigger}
					data-held={(held && !dragging) || undefined}
					data-dragging={dragging || undefined}
					data-paused={held || writing || paused || undefined}
					style={{ transformOrigin: start.origin }}
					className="group/story fixed inset-y-0 left-1/2 z-49 -ml-[calc(min(100vw,var(--app-frame-width))/2)] w-[min(100vw,var(--app-frame-width))] overflow-clip outline-none transition-[transform,opacity,border-radius] duration-300 ease-[cubic-bezier(0.2,0.9,0.25,1)] data-ending-style:scale-[0.12] data-ending-style:rounded-[50%] data-ending-style:opacity-0 data-starting-style:scale-[0.12] data-starting-style:rounded-[50%] data-starting-style:opacity-0 motion-reduce:transition-none"
					onKeyDown={(event) => {
						if (event.target instanceof HTMLInputElement) return;
						if (event.key === 'ArrowRight') changeStory(1);
						if (event.key === 'ArrowLeft') changeStory(-1);
					}}
				>
					{people.map((entry, index) => {
						const front = index === member;
						const told = entry.stories[shown[index] ?? 0];
						if (Math.abs(index - member) > 1 || !told) return null;
						return (
							<StoryPoster
								key={entry.memberId}
								person={entry}
								shown={shown[index] ?? 0}
								isMe={entry.memberId === currentMemberId}
								front={front}
								paused={paused}
								onPause={setPaused}
								onEnd={() => changeStory(1)}
								style={{
									transform: `translateX(calc(${(index - member) * 100}% + var(--drag, 0px)))`,
								}}
								surface={{
									onPointerDown: (event) => {
										if (!event.isPrimary) return;
										// The first tap next to the field only puts the keyboard away.
										if (document.activeElement instanceof HTMLInputElement)
											return popup.current?.focus({ preventScroll: true });
										event.currentTarget.setPointerCapture(event.pointerId);
										press.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
										setHeld(true);
									},
									onPointerMove: move,
									onPointerUp: release,
									onPointerCancel: letGo,
								}}
								reply={
									entry.memberId !== currentMemberId && (
										<StoryReply
											key={shown[index]}
											story={told}
											replies={replies}
											onWriting={front ? setWriting : ignore}
											onSent={() => popup.current?.focus({ preventScroll: true })}
										/>
									)
								}
							/>
						);
					})}
					{/* Safari colours its bars after what is fixed at the edges and keeps the first colour it
					    saw for an element, so every ground brings strips of its own. */}
					{['top-0', 'bottom-0'].map((edge) => (
						<span
							key={`${edge}:${person.memberId}`}
							aria-hidden
							className={`pointer-events-none fixed inset-x-0 h-1.5 group-data-dragging/story:hidden ${edge}`}
							style={posterStyle(person.name)}
						/>
					))}
					{/* The picture is a touch surface; these two and the arrow keys do the same. */}
					<button type="button" tabIndex={0} className="sr-only" onClick={() => changeStory(-1)}>
						{t('previous')}
					</button>
					<button type="button" tabIndex={0} className="sr-only" onClick={() => changeStory(1)}>
						{t('next')}
					</button>
					<p aria-live="polite" className="sr-only">
						{`${nameOf(person)}: ${story.subjects.join(', ')}`}
					</p>
				</DialogPrimitive.Popup>
			</DialogPrimitive.Portal>
		</Dialog>
	);
}
