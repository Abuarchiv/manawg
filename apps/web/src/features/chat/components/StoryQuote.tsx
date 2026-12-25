import { useLocale, useTranslations } from 'next-intl';
import { ThingTile } from '@/components/ui/thing';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { type StoryReply, storyPicture } from '../chat-story';
import styles from './chat.module.css';

interface StoryQuoteProps {
	id?: string | undefined;
	story: StoryReply;
	toViewer: boolean;
	isOwn: boolean;
}

/** What an answer from the start page is about, above its bubble; the line ties it to the sender's side. */
export function StoryQuote({ id, story, toViewer, isOwn }: StoryQuoteProps) {
	const locale = useLocale() as Locale;
	const t = useTranslations('chat.composer');
	const thing = storyPicture(story.subject, locale);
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
			{thing && <ThingTile thing={thing} size={56} />}
			{/* With large text the words move below the photo instead of breaking beside it. */}
			<div className="min-w-24 flex-1 basis-0">
				<p className="text-xs leading-[1.125rem] text-muted-foreground">
					{toViewer ? t('replyToYou') : t('replyTo', { name: story.name })}
				</p>
				<p className="mt-0.5 line-clamp-2 text-body font-semibold text-balance break-words hyphens-auto [hyphenate-limit-chars:8_4_4]">
					{story.subject}
				</p>
			</div>
		</div>
	);
}
