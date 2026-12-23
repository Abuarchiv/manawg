import { useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { type StoryGround, type StoryReply, storyPicture } from '../chat-story';
import { titleSize } from '../title-size';

const GROUNDS: Record<StoryGround, string> = {
	cloth: 'bg-post-shopping text-[#271507] dark:text-[#fff6dc]',
	chore: 'bg-post-chore text-on-post-chore',
	expense: 'bg-post-expense text-foreground',
	note: 'bg-post-note text-on-post-note',
};

/** The thing an answer is about, on top of the bubble: whose story it was, its title and its photo. */
export function StoryCard({ story, toViewer }: { story: StoryReply; toViewer: boolean }) {
	const t = useTranslations('chat.composer');
	const { ground, thing } = storyPicture(story.subject);
	return (
		<div
			className={cn(
				'@container relative isolate m-[5px] mb-0 flex min-h-[6.625rem] w-[17.5rem] max-w-[calc(100%-10px)] flex-col gap-0.5 overflow-hidden rounded-[1rem] px-3 py-2.5 before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(ellipse_at_80%_10%,rgb(255_255_255/0.4),transparent_70%)] dark:before:opacity-20',
				GROUNDS[ground],
			)}
		>
			{ground === 'cloth' && (
				<span
					aria-hidden
					className="story-cloth -z-1 [background-size:2.25rem_100%,100%_2.25rem,auto]! dark:brightness-90"
				/>
			)}
			<p className="text-sm leading-[1.125rem] font-semibold">
				{toViewer ? t('replyToYou') : t('replyTo', { name: story.name })}
			</p>
			<p
				className={cn(
					'line-clamp-3 pb-[0.08em] leading-[1.08] font-extrabold tracking-[-0.03em] break-words',
					thing && 'w-[64%]',
				)}
				style={titleSize(story.subject, ground === 'note' ? 1.125 : 1.875, thing ? 108 : 160)}
			>
				{story.subject}
			</p>
			{thing && (
				<span
					aria-hidden
					className="absolute inset-y-0 end-1.5 -z-1 flex w-[38%] items-center justify-center"
				>
					<ThingPhoto thing={thing} box={118} className="rotate-3 thing-shadow" />
				</span>
			)}
		</div>
	);
}
