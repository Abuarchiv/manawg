import { useTranslations } from 'next-intl';
import { type RefObject, use, useCallback, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { haptic } from '@/shared/lib/haptics';
import { afterOverlayHistorySettled } from '@/shared/lib/use-dismiss-on-back';
import { canDeleteMessage, canEditMessage } from '../chat-pure';
import type { ReactionSummary } from '../chat-types';
import type { useMessageBubbleActions } from '../hooks/use-message-bubble-actions';
import { BubbleBody, type BubbleBodyProps } from './BubbleBody';
import { MessageReactions } from './MessageBubbleParts';
import { MessageMenu } from './MessageMenu';
import { MessageSheet } from './MessageSheet';
import { ReuseSheetSlot } from './reuse-sheet-slot';

export type BubbleOverlay = 'menu' | 'emoji' | 'delete' | 'reuse' | null;

interface MessageOverlaysProps {
	/** What the bubble in the history shows; the menu lifts a copy of it. */
	bubble: BubbleBodyProps;
	reactions: ReactionSummary[];
	readBy: readonly string[];
	currentMemberId: string;
	isAdmin: boolean;
	actions: ReturnType<typeof useMessageBubbleActions>;
	overlay: BubbleOverlay;
	setOverlay: (overlay: BubbleOverlay) => void;
	onLift: (lifted: boolean) => void;
	/** True for the click that ends a long press: it lands on the new backdrop. */
	swallowsClick: () => boolean;
	onReact: (emoji: string, mine: boolean) => void;
	onReply: () => void;
	liftRef: RefObject<HTMLElement | null>;
	triggerRef: RefObject<HTMLElement | null>;
	/** Takes the focus once the message is gone. */
	deletedRef: RefObject<HTMLElement | null>;
}

/** The menu of one message and the sheets it leads to. */
export function MessageOverlays({
	bubble,
	reactions,
	readBy,
	currentMemberId,
	isAdmin,
	actions,
	overlay,
	setOverlay,
	onLift,
	swallowsClick,
	onReact,
	onReply,
	liftRef,
	triggerRef,
	deletedRef,
}: MessageOverlaysProps) {
	const t = useTranslations('chat.menu');
	const toast = useToast();
	const { message, senderName, isOwn } = bubble;
	const isDeleted = Boolean(message.deletedAt);
	const ReuseSheet = use(ReuseSheetSlot);
	const written = (bubble.story?.reply ?? message.body ?? '').trim();
	// Every opening is a fresh sheet, and the last one stays mounted while it slides out.
	const [reuseCount, setReuseCount] = useState(0);
	// Reply and edit put the focus into their own field when the menu closes.
	const focusMovesOn = useRef(false);
	const finalFocus = useCallback(() => {
		if (!focusMovesOn.current) return deletedRef.current ?? triggerRef.current ?? true;
		focusMovesOn.current = false;
		return false;
	}, [deletedRef, triggerRef]);

	function leave(next: () => void) {
		focusMovesOn.current = true;
		setOverlay(null);
		next();
	}
	/** The menu gives its history entry back first, or the sheet's would be popped in its place. */
	function openSheet(view: 'emoji' | 'delete' | 'reuse') {
		actions.clearError();
		leave(() => window.setTimeout(() => afterOverlayHistorySettled(() => setOverlay(view)), 0));
	}
	async function copy() {
		setOverlay(null);
		try {
			await navigator.clipboard.writeText(bubble.story?.reply ?? message.body ?? '');
			haptic('selection');
			toast.success(t('copied'));
		} catch {
			toast.error(t('copyFailed'));
		}
	}
	const mayDelete = canDeleteMessage(message, {
		id: currentMemberId,
		role: isAdmin ? 'admin' : null,
	});

	return (
		<>
			<MessageMenu
				title={isOwn ? t('ownTitle') : t('title', { name: senderName })}
				isOwn={isOwn}
				open={overlay === 'menu' && !isDeleted}
				onClose={(reason) => {
					if (reason !== 'outside-press' || !swallowsClick()) setOverlay(null);
				}}
				onLift={onLift}
				source={liftRef}
				bubble={
					<>
						<BubbleBody {...bubble} />
						<MessageReactions
							reactions={reactions}
							senderName={senderName}
							pendingEmoji={null}
							isOwn={isOwn}
						/>
					</>
				}
				finalFocus={finalFocus}
				reactions={reactions}
				readBy={readBy}
				readByAll={bubble.readByAll}
				onReact={(emoji, mine) => {
					setOverlay(null);
					onReact(emoji, mine);
				}}
				onMoreReactions={() => openSheet('emoji')}
				onReply={() => {
					haptic('selection');
					leave(onReply);
				}}
				onCopy={message.body ? () => void copy() : undefined}
				onReuse={
					ReuseSheet && written
						? () => {
								setReuseCount((count) => count + 1);
								openSheet('reuse');
							}
						: undefined
				}
				onEdit={
					canEditMessage(message, { id: currentMemberId })
						? () => leave(actions.startEdit)
						: undefined
				}
				onDelete={mayDelete ? () => openSheet('delete') : undefined}
				hasDraft={actions.hasDraft}
			/>
			<MessageSheet
				view={(overlay === 'emoji' || overlay === 'delete') && !isDeleted ? overlay : null}
				onClose={() => {
					if (!actions.pendingRef.current) setOverlay(null);
				}}
				onPickEmoji={async (emoji) => {
					const mine = reactions.some((reaction) => reaction.emoji === emoji && reaction.mine);
					const failure = mine ? null : await actions.toggleReaction(emoji, false);
					if (!failure) setOverlay(null);
					return failure;
				}}
				deleting={actions.pending}
				error={actions.error}
				onConfirmDelete={() => void actions.remove()}
				finalFocus={finalFocus}
			/>
			{ReuseSheet && reuseCount > 0 && (
				<ReuseSheet
					key={reuseCount}
					open={overlay === 'reuse' && !isDeleted}
					onOpenChange={(open) => {
						if (!open) setOverlay(null);
					}}
					text={written}
					finalFocus={finalFocus}
				/>
			)}
		</>
	);
}
