'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { DashboardData } from '@/composition/dashboard-data';
import { buildStories, type MemberStories } from '@/composition/stories';
import { cn } from '@/shared/lib/cn';
import { useSeenStories } from '../_hooks/use-seen-stories';
import { storyThings } from './story-things';

// Opened by a tap; the start page should not pay for it.
const StoryViewer = dynamic(() => import('./StoryViewer').then((m) => m.StoryViewer), {
	ssr: false,
});

export interface OpenStory {
	member: number;
	story: number;
	/** Where the finger was, so the viewer grows out of the avatar. */
	origin: string;
}

/** Faces of everyone who did something this week; a yellow ring means there is something new. */
export function StoryTray({ activity }: { activity: DashboardData['activity'] }) {
	const t = useTranslations('home.stories');
	const { wg, identity, members } = useWg();
	const { seen, markSeen } = useSeenStories(wg.id, identity.memberId);
	const [open, setOpen] = useState<OpenStory | null>(null);
	const people = useMemo(
		() => buildStories(activity, members, identity.memberId, Date.now()),
		[activity, members, identity.memberId],
	);
	if (people.length === 0) return null;

	const firstUnseen = (person: MemberStories) =>
		person.stories.findIndex((story) => story.timestamp > (seen?.[person.memberId] ?? ''));

	return (
		<section aria-label={t('label')}>
			<ul className="-mx-5 flex gap-3 overflow-x-auto px-5 [scrollbar-width:none]">
				{people.map((person, index) => {
					const isMe = person.memberId === identity.memberId;
					const unseen = firstUnseen(person);
					const fresh = seen !== null && unseen >= 0;
					const newest = person.stories.at(-1);
					const thing = newest && storyThings(newest)[0];
					return (
						<li key={person.memberId}>
							<button
								type="button"
								aria-label={t(isMe ? 'openOwn' : fresh ? 'openNew' : 'open', {
									name: person.name,
								})}
								className="flex w-19 flex-col items-center gap-1.5 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.94]"
								onClick={(event) => {
									const box = event.currentTarget.getBoundingClientRect();
									setOpen({
										member: index,
										story: Math.max(0, unseen),
										origin: `${box.left + box.width / 2}px ${box.top + 38}px`,
									});
								}}
							>
								<span
									className={cn(
										'relative flex size-19 items-center justify-center rounded-full border-[3px] p-[3px] transition-colors duration-300',
										fresh ? 'border-yellow' : 'border-border',
									)}
								>
									{thing ? (
										<>
											<span
												className="flex size-full items-center justify-center overflow-hidden rounded-full"
												style={memberTint(person.name)}
											>
												<ThingPhoto thing={thing} box={52} />
											</span>
											<MemberAvatar
												name={person.name}
												size={28}
												className="absolute -right-1 -bottom-1 box-content border-[3px] border-background"
											/>
										</>
									) : (
										<MemberAvatar name={person.name} size={64} />
									)}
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
			</ul>
			{open && (
				<StoryViewer
					people={people}
					start={open}
					currentMemberId={identity.memberId}
					onSeen={markSeen}
					onClosed={() => setOpen(null)}
				/>
			)}
		</section>
	);
}
