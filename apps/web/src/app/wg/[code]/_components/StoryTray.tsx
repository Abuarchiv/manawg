'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { PlusIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { DashboardData } from '@/composition/dashboard-data';
import { buildStories, type MemberStories } from '@/composition/stories';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { usePreload } from '@/shared/lib/use-preload';
import { whenOnline } from '@/shared/lib/when-online';
import { thingRatio } from '@/shared/things';
import type { Replies } from '../_hooks/use-replies';
import { useSeenStories } from '../_hooks/use-seen-stories';
import type { OpenStory } from './StoryViewer';
import { storyThings } from './story-things';

// Opened by a tap; the start page should not pay for it.
const loadViewer = () => import('./StoryViewer').then((m) => m.StoryViewer);
const StoryViewer = dynamic(whenOnline(loadViewer), {
	ssr: false,
});

const ring =
	'relative flex size-[68px] items-center justify-center rounded-full border-[2.5px] p-[2.5px] transition-colors duration-300';
const column =
	'flex w-[68px] flex-col items-center gap-1 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.94]';

const PLACES = [1, 2, 3];

/** Faces of everyone who did something this week; a green ring means there is something new. */
export function StoryTray({
	activity,
	replies,
	invites,
}: {
	activity: DashboardData['activity'];
	replies: Replies;
	/** A flat that is still filling up: free places next to the faces, each a way to invite. */
	invites: boolean;
}) {
	const locale = useLocale() as Locale;
	usePreload(loadViewer);
	const t = useTranslations('home.stories');
	const tInvite = useTranslations('home.invite');
	const { wg, identity, members } = useWg();
	const { seen, markSeen } = useSeenStories(wg.id, identity.memberId);
	const [open, setOpen] = useState<OpenStory | null>(null);
	const people = useMemo(
		() => buildStories(activity, members, identity.memberId, wg.timeZone, Date.now()),
		[activity, members, identity.memberId, wg.timeZone],
	);
	if (people.length === 0 && !invites) return null;

	const firstUnseen = (person: MemberStories) =>
		person.stories.findIndex((story) => story.timestamp > (seen?.[person.memberId] ?? ''));
	/** The ring shows exactly the story it opens with: the first new one, else the latest. */
	const opensWith = (person: MemberStories) => {
		const unseen = firstUnseen(person);
		return unseen < 0 ? person.stories.length - 1 : unseen;
	};
	const quietFaces = invites
		? members.filter(
				(member) => member.active && !people.some((person) => person.memberId === member.id),
			)
		: [];

	return (
		<section aria-label={t('label')}>
			<ul className="-mx-5 flex gap-3.5 overflow-x-auto px-5 [scrollbar-width:none]">
				{people.map((person, index) => {
					const isMe = person.memberId === identity.memberId;
					const fresh = seen !== null && !isMe && firstUnseen(person) >= 0;
					const story = person.stories[opensWith(person)];
					const thing = story && storyThings(story, locale)[0];
					return (
						<li key={person.memberId}>
							<button
								type="button"
								tabIndex={0}
								aria-label={t(isMe ? 'openOwn' : fresh ? 'openNew' : 'open', {
									name: person.name,
								})}
								className={column}
								onClick={(event) => {
									const box = event.currentTarget.getBoundingClientRect();
									replies.closeField();
									setOpen({
										member: index,
										shown: people.map(opensWith),
										origin: `${box.left + box.width / 2}px ${box.top + 34}px`,
										trigger: event.currentTarget,
									});
								}}
							>
								<span className={cn(ring, fresh ? 'border-brand' : 'border-border')}>
									<span
										className="flex size-full items-center justify-center overflow-hidden rounded-full"
										style={memberTint(person.name)}
									>
										{thing ? (
											<ThingPhoto
												thing={thing}
												// A slim thing leans and is larger, so it fills the round as well.
												{...(thingRatio(thing) < 0.42
													? { box: 70, className: 'rotate-[28deg]' }
													: { box: 50 })}
											/>
										) : (
											<MemberAvatar name={person.name} size={58} />
										)}
									</span>
								</span>
								<span
									className={cn(
										'w-full truncate text-center text-xs',
										fresh ? 'font-semibold' : 'text-muted-foreground',
									)}
								>
									{isMe ? t('you') : person.name}
								</span>
							</button>
						</li>
					);
				})}
				{quietFaces.map((member) => (
					<li key={member.id} className={column}>
						<span className={cn(ring, 'border-border')}>
							<MemberAvatar name={member.name} size={58} />
						</span>
						<span className="w-full truncate text-center text-xs text-muted-foreground">
							{member.id === identity.memberId ? t('you') : member.name}
						</span>
					</li>
				))}
				{invites && (
					<li className="flex min-w-0 flex-1">
						<Link
							href={`/wg/${encodeURIComponent(wg.shareCode)}/settings#access`}
							aria-label={tInvite('invite')}
							className={cn(column, 'w-auto')}
						>
							<span className="flex gap-4" aria-hidden>
								{PLACES.slice(0, Math.max(1, 4 - members.length)).map((place) => (
									<span
										key={place}
										className="flex size-[68px] items-center justify-center rounded-full border-2 border-dashed border-foreground/30 text-muted-foreground"
									>
										<PlusIcon className="size-5" />
									</span>
								))}
							</span>
							<span className="text-center text-xs font-semibold">{t('invite')}</span>
						</Link>
					</li>
				)}
			</ul>
			{open && (
				<StoryViewer
					people={people}
					start={open}
					currentMemberId={identity.memberId}
					replies={replies}
					onSeen={markSeen}
					onClosed={() => setOpen(null)}
				/>
			)}
		</section>
	);
}
