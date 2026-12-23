'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, type RefObject, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { ImagePreviewDialog } from '@/components/wg/ImagePreviewDialog';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Message } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { personStyle } from '../chat-person';
import { reactorNames } from '../chat-reactions';
import { writtenText } from '../chat-story';
import type { BubbleMessage, ReactionSummary } from '../chat-types';
import styles from './chat.module.css';

interface MessageEditFormProps {
	messageId: string;
	draft: string;
	maxLength: number;
	error: Message | null;
	pending: boolean;
	textareaRef: RefObject<HTMLTextAreaElement | null>;
	onChange: (value: string) => void;
	onSave: () => void;
	onCancel: () => void;
	/** Escape cancels only while no save is running. */
	canCancel: () => boolean;
}

export function MessageEditForm({
	messageId,
	draft,
	maxLength,
	error,
	pending,
	textareaRef,
	onChange,
	onSave,
	onCancel,
	canCancel,
}: MessageEditFormProps) {
	const t = useTranslations('chat.bubble');
	return (
		<div className="col-span-full mt-0.5 mb-1 flex w-full min-w-0 flex-col gap-1 rounded-[1.625rem] bg-background p-1.5 shadow-float ring-2 ring-yellow">
			<Textarea
				ref={textareaRef}
				value={draft}
				onChange={(event) => onChange(event.target.value)}
				onKeyDown={(event) => {
					if (event.nativeEvent.isComposing) return;
					if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
						event.preventDefault();
						onSave();
					}
					if (event.key === 'Escape' && canCancel()) onCancel();
				}}
				rows={2}
				disabled={pending}
				maxLength={maxLength}
				aria-label={t('editAria')}
				aria-invalid={Boolean(error)}
				aria-describedby={error ? `message-edit-error-${messageId}` : undefined}
				className="min-h-16 resize-none border-0 bg-transparent px-3 py-2 focus-visible:ring-0"
			/>
			<div className="flex flex-wrap justify-end gap-1">
				<Button variant="ghost" className="min-h-11" disabled={pending} onClick={onCancel}>
					{t('cancel')}
				</Button>
				<Button className="min-h-11" disabled={pending || !draft.trim()} onClick={onSave}>
					{pending && <Spinner data-icon="inline-start" aria-hidden />}
					{pending ? t('saving') : t('save')}
				</Button>
			</div>
		</div>
	);
}

interface ReplyQuoteProps {
	onYellow: boolean;
	/** Null when the quoted message is older than the loaded pages. */
	replyTo: BubbleMessage | null;
	names: readonly string[];
	senderName: string;
	/** Missing in the copy of a bubble that lifts for its menu. */
	onJump?: (() => void) | undefined;
}

/** The message a reply answers, with a bar in the colour of who wrote it; a tap jumps to it. */
export function ReplyQuote({ onYellow, replyTo, names, senderName, onJump }: ReplyQuoteProps) {
	const t = useTranslations('chat');
	return (
		<button
			type="button"
			tabIndex={0}
			onClick={onJump}
			style={personStyle(senderName)}
			className={cn(
				styles.person,
				'relative z-1 mx-2 mt-2 block w-[calc(100%-1rem)] min-w-0 overflow-hidden rounded-[0.625rem] py-1.5 ps-3 pe-2.5 text-start text-sm leading-[1.125rem] outline-none before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-(--name) focus-visible:ring-3 focus-visible:ring-ring',
				onYellow ? 'bg-black/7' : 'bg-black/5 dark:bg-white/9',
			)}
		>
			<span className="sr-only">{t('menu.jumpToQuote')} </span>
			<span className="block font-bold text-(--name) [overflow-wrap:anywhere]">
				{replyTo ? senderName : t('menu.olderMessage')}
			</span>
			{replyTo && (
				<span className="line-clamp-3 [overflow-wrap:anywhere]">
					{replyTo.deletedAt
						? t('deleted')
						: (writtenText(replyTo.body, names) ??
							(replyTo.imageUrl ? t('view.imagePreview') : '…'))}
				</span>
			)}
		</button>
	);
}

interface MessageReactionsProps {
	reactions: ReactionSummary[];
	senderName: string;
	/** The emoji whose change is on its way; it shows at once, faded until the server has it. */
	pendingEmoji: string | null;
	onToggle?: (emoji: string, mine: boolean) => void;
	isOwn: boolean;
}

const EMOJI = 'h-6 min-h-0 w-[1.375rem] min-w-0 rounded-full p-0 text-base leading-none';

/** One pill with all reactions and their number over the lower edge of the bubble; a tap on one joins in or takes the own one back. */
export function MessageReactions({
	reactions,
	senderName,
	pendingEmoji,
	onToggle,
	isOwn,
}: MessageReactionsProps) {
	const t = useTranslations('chat.bubble');
	const { members, identity } = useWg();
	const words = { you: t('you'), former: t('formerMember') };
	const isNew = pendingEmoji && !reactions.some((reaction) => reaction.emoji === pendingEmoji);
	if (reactions.length === 0 && !isNew) return null;
	const total = reactions.reduce((sum, reaction) => sum + reaction.count, isNew ? 1 : 0);
	return (
		<div
			className={cn(
				'relative z-1 -mt-3 flex min-h-[1.6875rem] max-w-[calc(100%-0.75rem)] flex-wrap items-center rounded-full border border-transparent bg-(--chip) px-1.5 text-meta leading-none font-semibold shadow-[0_1px_2.5px_rgb(70_50_10/0.24)] dark:shadow-[0_0_0_1px_var(--border)]',
				isOwn ? 'me-2.5' : 'ms-2.5',
			)}
		>
			{reactions.map((reaction) => {
				const who = reactorNames(reaction.memberIds, members, identity.memberId, words);
				return (
					<Button
						key={reaction.emoji}
						variant="ghost"
						size="xs"
						className={cn(EMOJI, styles.chip, pendingEmoji === reaction.emoji && 'opacity-60')}
						onClick={() => onToggle?.(reaction.emoji, reaction.mine)}
						disabled={pendingEmoji !== null}
						aria-pressed={reaction.mine}
						title={who}
						aria-label={t(reaction.mine ? 'reactionRemoveAria' : 'reactionAddAria', {
							emoji: reaction.emoji,
							count: String(reaction.count),
							who,
							sender: senderName,
						})}
					>
						{reaction.emoji}
					</Button>
				);
			})}
			{isNew && (
				<span
					aria-hidden
					className={cn(EMOJI, styles.chip, 'inline-flex items-center justify-center opacity-60')}
				>
					{pendingEmoji}
				</span>
			)}
			{total > 1 && (
				<span aria-hidden className="px-1 text-muted-foreground">
					{total}
				</span>
			)}
		</div>
	);
}

/** A picture in the chat; a tap shows it full size. `swallowsClick` drops the tap that ends a long press. */
export function MessageImage({
	imageUrl,
	senderName,
	swallowsClick,
	children,
}: {
	imageUrl: string;
	senderName: string;
	swallowsClick: () => boolean;
	/** Lies on the picture. */
	children?: ReactNode;
}) {
	const t = useTranslations('chat.bubble');
	const [open, setOpen] = useState(false);
	const label = t('imageAlt', { name: senderName });
	return (
		<>
			<button
				type="button"
				tabIndex={0}
				onClick={() => {
					if (!swallowsClick()) setOpen(true);
				}}
				className="relative z-1 m-[5px] block max-w-[calc(100%-10px)] overflow-hidden rounded-[0.9375rem] bg-secondary outline-none last:mb-[5px] not-last:mb-0 focus-visible:ring-3 focus-visible:ring-ring"
			>
				<span className="sr-only">{t('imageFullAria')}</span>
				{/* biome-ignore lint/performance/noImgElement: user-uploaded storage URL, next/image is not used for these */}
				<img
					src={imageUrl}
					alt={label}
					loading="lazy"
					draggable={false}
					className="max-h-80 min-h-32 w-[17.5rem] object-cover"
				/>
				{children}
			</button>
			{open && <ImagePreviewDialog src={imageUrl} label={label} onClose={() => setOpen(false)} />}
		</>
	);
}
