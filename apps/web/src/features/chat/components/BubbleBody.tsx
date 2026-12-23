import { Check, CheckCheck, CircleAlert, Clock } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatTimeFull } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { personStyle } from '../chat-person';
import { isSingleEmoji } from '../chat-pure';
import { parseStoryReply } from '../chat-story';
import type { BubbleMessage } from '../chat-types';
import styles from './chat.module.css';
import { MessageImage, ReplyQuote } from './MessageBubbleParts';
import { MessageText } from './MessageText';
import { StoryCard } from './StoryCard';

export interface BubbleBodyProps {
	message: BubbleMessage;
	senderName: string;
	isOwn: boolean;
	/** First bubble of a run by the same person: carries the name, and the corner above it is round. */
	startsRun: boolean;
	memberNames: readonly string[];
	ownName: string;
	/** Null when the message answers nothing; its `message` is null when it lies in an older page. */
	quote: { message: BubbleMessage | null; senderName: string } | null;
	/** Leaves room at the lower edge for the reactions that hang over it. */
	hasReactions: boolean;
	/** Own messages: everyone else has read this one. */
	readByAll: boolean;
	bodyId?: string | undefined;
	onJump?: () => void;
	/** True for the click that ends a gesture on the bubble. */
	swallowsClick?: () => boolean;
}

/** One line of the bubble that reaches from edge to edge, so that a picture can sit closer. */
const LINE = 'px-[0.8125rem]';

/** What a bubble shows: name, quote or story, picture, text, and the time at the lower right. */
export function BubbleBody({
	message,
	senderName,
	isOwn,
	startsRun,
	memberNames,
	ownName,
	quote,
	hasReactions,
	readByAll,
	bodyId,
	onJump,
	swallowsClick = () => false,
}: BubbleBodyProps) {
	const story = quote ? null : parseStoryReply(message.body, memberNames);
	const text = story ? story.reply : message.body;
	const isEmoji = isSingleEmoji(text);
	const isBigEmoji = isEmoji && !quote && !story && !message.imageUrl;
	const showsName = !isOwn && startsRun && !isBigEmoji;
	const meta = (
		<BubbleMeta
			message={message}
			isOwn={isOwn}
			readByAll={readByAll}
			on={isBigEmoji ? 'paper' : message.body ? 'bubble' : 'picture'}
		/>
	);
	return (
		<div
			style={personStyle(senderName)}
			// The transparent border shows up in forced colors, where the fills drop out.
			className={cn(
				'relative w-fit max-w-full min-w-0 rounded-[1.25rem] border border-transparent text-base leading-[1.3125rem]',
				styles.person,
				isOwn ? 'rounded-br-[0.375rem]' : 'rounded-bl-[0.375rem]',
				!startsRun && (isOwn ? 'rounded-tr-[0.375rem]' : 'rounded-tl-[0.375rem]'),
				hasReactions && !isBigEmoji && 'pb-1.5',
				!isBigEmoji && [
					'shadow-[0_1px_1.5px_rgb(70_50_10/0.16)] dark:shadow-none',
					isOwn ? [styles.own, 'bg-(--own) text-on-yellow'] : 'bg-(--bubble)',
				],
			)}
		>
			{showsName && (
				<p
					className={cn(
						LINE,
						'truncate pt-2 text-sm leading-[1.125rem] font-bold text-(--name)',
						(message.imageUrl || story) && 'pb-0.5',
					)}
				>
					{senderName}
				</p>
			)}
			{quote && (
				<ReplyQuote
					isOwn={isOwn}
					replyTo={quote.message}
					senderName={quote.senderName}
					onJump={onJump}
				/>
			)}
			{message.imageUrl && (
				<MessageImage
					imageUrl={message.imageUrl}
					senderName={senderName}
					swallowsClick={swallowsClick}
				>
					{!message.body && meta}
				</MessageImage>
			)}
			{text && (
				<div id={bodyId}>
					{story && <StoryCard story={story} toViewer={story.name === ownName} />}
					<p
						className={cn(
							// The time floats: behind the last words when it fits there, on its own line when not.
							'flow-root whitespace-pre-wrap [overflow-wrap:anywhere]',
							isBigEmoji
								? 'text-[2.75rem] leading-[3.25rem]'
								: [
										LINE,
										'pb-2',
										showsName && !story && !quote && !message.imageUrl ? 'pt-0.5' : 'pt-2',
									],
							isEmoji &&
								story &&
								'text-[2.25rem] leading-[2.625rem] *:data-[slot=bubble-meta]:mt-5',
						)}
					>
						<MessageText body={text} names={memberNames} ownName={ownName} />
						{meta}
					</p>
				</div>
			)}
		</div>
	);
}

const META = {
	bubble: 'float-end ms-3 mt-[0.3125rem] -mb-0.5',
	picture: 'absolute end-2 bottom-2 rounded-full bg-black/60 px-2 py-0.5 text-white',
	paper: 'rounded-full bg-background px-2 py-0.5 text-muted-foreground',
};

/** Time, and for own messages how far they got. Only the server's answer turns the clock into a check. */
function BubbleMeta({
	message: { createdAt, editedAt, outgoing },
	isOwn,
	readByAll,
	on,
}: {
	message: BubbleMessage;
	isOwn: boolean;
	readByAll: boolean;
	on: keyof typeof META;
}) {
	const t = useTranslations('chat.bubble');
	const locale = useLocale() as Locale;
	const [Icon, status] =
		outgoing?.status === 'failed'
			? [CircleAlert, t('failed')]
			: outgoing
				? [Clock, t('sending')]
				: readByAll
					? [CheckCheck, t('readAll')]
					: [Check, t('sent')];
	return (
		<span
			data-slot="bubble-meta"
			className={cn(
				'flex w-fit items-center gap-1 text-xs leading-4 whitespace-nowrap',
				META[on],
				on === 'bubble' && (isOwn ? 'text-on-yellow/75' : 'text-foreground/75'),
			)}
		>
			{editedAt && <span>{t('edited')}</span>}
			<time dateTime={createdAt} title={formatTimeFull(createdAt, locale)}>
				{dateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(createdAt))}
			</time>
			{isOwn && (
				<>
					<Icon aria-hidden className="size-4 shrink-0" />
					<span className="sr-only">{status}</span>
				</>
			)}
		</span>
	);
}
