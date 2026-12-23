import { useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import { type StoryGround, type StoryReply, storyPicture } from '../chat-story';
import styles from './chat.module.css';

const GROUNDS: Record<StoryGround, string> = {
	cloth: 'bg-post-shopping',
	chore: 'bg-post-chore',
	expense: 'bg-post-expense',
	note: 'bg-post-note',
};

interface StoryQuoteProps {
	id?: string | undefined;
	story: StoryReply;
	toViewer: boolean;
	isOwn: boolean;
}

/** What an answer from the start page is about, above its bubble; the line ties it to the sender's side. */
export function StoryQuote({ id, story, toViewer, isOwn }: StoryQuoteProps) {
	const t = useTranslations('chat.composer');
	const { ground, thing } = storyPicture(story.subject);
	return (
		<div
			id={id}
			className={cn(
				styles.quote,
				'mb-1.5 flex max-w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1',
				isOwn
					? 'flex-row-reverse border-e-2 pe-2.5 text-end [--inward:-0.625rem]'
					: 'border-s-2 ps-2.5 [--inward:0.625rem]',
			)}
		>
			{thing && (
				<span
					aria-hidden
					className={cn(
						'relative isolate flex size-[64px] shrink-0 items-center justify-center overflow-hidden rounded-[16px]',
						GROUNDS[ground],
					)}
				>
					{ground === 'cloth' && (
						<span className="story-cloth -z-1 [background-size:1rem_100%,100%_1rem,auto]! dark:brightness-90" />
					)}
					<ThingPhoto thing={thing} box={68} className="max-h-[56px] max-w-[56px]" />
				</span>
			)}
			{/* With large text the words move below the photo instead of breaking beside it. */}
			<div className="min-w-24 flex-1 basis-0">
				<p className="text-xs leading-[1.125rem] text-muted-foreground">
					{toViewer ? t('replyToYou') : t('replyTo', { name: story.name })}
				</p>
				<p className="mt-0.5 line-clamp-2 text-body font-semibold text-balance break-words hyphens-auto [-webkit-hyphenate-limit-before:4] [hyphenate-limit-chars:8_4_4]">
					{story.subject}
				</p>
			</div>
		</div>
	);
}
