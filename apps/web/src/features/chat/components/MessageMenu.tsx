'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { useTranslations } from 'next-intl';
import { type ReactNode, type RefObject, useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import {
	ChatIcon,
	CopyIcon,
	ForwardIcon,
	type Icon,
	PencilIcon,
	PlusIcon,
	TrashIcon,
} from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { cn } from '@/shared/lib/cn';
import { QUICK_REACTIONS } from '../chat-pure';
import { reactorNames } from '../chat-reactions';
import type { ReactionSummary } from '../chat-types';
import styles from './chat.module.css';
import { EMOJI_BUTTON } from './EmojiPicker';

/** Room between reactions, bubble and actions. */
const GAP_PX = 12;
/** A long message is cut off to what is left, but never below this. */
const BUBBLE_MIN_PX = 72;
/** The second tap of a slow double tap comes when the menu already stands; it must not close it. */
const TAP_GUARD_MS = 300;

const spring = 'duration-[220ms] ease-[cubic-bezier(0.3,1.35,0.5,1)] motion-reduce:transform-none';
const leaving =
	'group-data-ending-style/menu:duration-[140ms] group-data-ending-style/menu:ease-out';

interface MessageMenuProps {
	title: string;
	isOwn: boolean;
	open: boolean;
	onClose: (reason: string) => void;
	/** The menu stands and shows its own copy of the bubble, or is gone again. */
	onLift: (lifted: boolean) => void;
	/** The bubble in the history; the menu opens where it stands. */
	source: RefObject<HTMLElement | null>;
	bubble: ReactNode;
	finalFocus: () => HTMLElement | boolean;
	reactions: ReactionSummary[];
	/** Own messages: names of the members who have read this one. */
	readBy: readonly string[];
	readByAll: boolean;
	onReact: (emoji: string, mine: boolean) => void;
	onMoreReactions: () => void;
	onReply: () => void;
	/** Missing when the message has no text, or the viewer may not edit or delete it. */
	onCopy?: (() => void) | undefined;
	/** Missing when the message has no text. */
	onReuse?: (() => void) | undefined;
	onEdit?: (() => void) | undefined;
	onDelete?: (() => void) | undefined;
	hasDraft: boolean;
}

/**
 * Everything one can do with a message, at the message: it lifts off the history with the
 * reactions above it and the actions below.
 */
export function MessageMenu({
	open,
	onClose,
	onLift,
	finalFocus,
	title,
	...content
}: MessageMenuProps) {
	const openedAt = useRef(0);
	return (
		<Dialog
			open={open}
			onOpenChange={(next, details) => {
				const early = performance.now() - openedAt.current < TAP_GUARD_MS;
				if (!next && !(details.reason === 'outside-press' && early)) onClose(details.reason);
			}}
			onOpenChangeComplete={(next) => {
				if (!next) onLift(false);
			}}
		>
			<DialogPrimitive.Portal>
				<DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/20 transition-opacity duration-[180ms] data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/50" />
				<DialogPrimitive.Viewport className="fixed inset-0 z-50 overflow-y-auto overscroll-contain pt-[max(0.5rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,var(--safe-area-bottom,0px))]">
					<DialogPrimitive.Popup
						finalFocus={finalFocus}
						className={cn(
							styles.room,
							styles.menu,
							// Between the parts one touches the history behind them, which closes the menu.
							'group/menu pointer-events-none flex flex-col gap-3 text-foreground outline-none *:pointer-events-auto',
							content.isOwn ? 'items-end' : 'items-start',
						)}
					>
						<DialogPrimitive.Title className="sr-only absolute">{title}</DialogPrimitive.Title>
						<MenuParts
							{...content}
							open={open}
							onStand={() => {
								openedAt.current = performance.now();
								onLift(true);
							}}
						/>
					</DialogPrimitive.Popup>
				</DialogPrimitive.Viewport>
			</DialogPrimitive.Portal>
		</Dialog>
	);
}

function MenuParts({
	open,
	onStand,
	source,
	isOwn,
	bubble,
	reactions,
	readBy,
	readByAll,
	onReact,
	onMoreReactions,
	onReply,
	onCopy,
	onReuse,
	onEdit,
	onDelete,
	hasDraft,
}: Omit<MessageMenuProps, 'onClose' | 'onLift' | 'finalFocus' | 'title'> & {
	onStand: () => void;
}) {
	const t = useTranslations('chat');
	const { members, identity } = useWg();
	const words = { you: t('bubble.you'), former: t('bubble.formerMember') };
	const barRef = useRef<HTMLDivElement>(null);
	const bubbleRef = useRef<HTMLDivElement>(null);
	const cardRef = useRef<HTMLDivElement>(null);

	// The history can move while the menu is open (a new message, the keyboard closing), so the way
	// back is measured again when it closes.
	// biome-ignore lint/correctness/useExhaustiveDependencies: measured when the menu opens or closes
	useLayoutEffect(() => {
		const place = () => {
			const from = source.current?.getBoundingClientRect();
			const [bar, copy, card] = [barRef, bubbleRef, cardRef].map((ref) => ref.current);
			const column = bar?.parentElement;
			const view = column?.parentElement;
			if (!from || !column || !bar || !copy || !card || !view) return;
			const frame = source.current?.closest('[data-chat-frame]')?.getBoundingClientRect();
			// Only the side the bubble hangs on follows it; bar and card may be wider than a short bubble.
			// Set before anything is measured: the width decides how tall the card is.
			column.style.paddingInline = isOwn
				? `${GAP_PX}px ${view.clientWidth - from.right}px`
				: `${from.left}px ${GAP_PX}px`;
			const top = Number.parseFloat(getComputedStyle(view).paddingTop);
			const bottom = view.clientHeight - Number.parseFloat(getComputedStyle(view).paddingBottom);
			const below = bottom - card.offsetHeight - GAP_PX;
			const room = Math.max(below - top - bar.offsetHeight - GAP_PX, BUBBLE_MIN_PX);
			copy.style.width = `${from.width}px`;
			// Without room for both, the story goes: the answer is what one acts on.
			copy.toggleAttribute('data-short', from.height > room);
			const full = from.height > room ? copy.scrollHeight : from.height;
			const height = Math.min(full, room);
			const above = top + copy.offsetTop - bar.offsetTop;
			const start = from.bottom - full;
			const bubbleTop = Math.max(above, Math.min(start, below - height));
			column.style.marginTop = `${bubbleTop - above}px`;
			column.style.setProperty('--from', `${start - bubbleTop}px`);
			copy.style.maxHeight = `${height}px`;
			copy.toggleAttribute('data-cut', height < full);
			if (!isOwn && frame) {
				// Seven reactions are wider than what lies right of the avatar.
				const over = from.left + bar.offsetWidth - (frame.right - GAP_PX);
				bar.style.marginInlineStart = `${-Math.max(0, over)}px`;
			}
		};
		place();
		if (!open) return;
		onStand();
		// Safari reports the keyboard only on the visual viewport.
		const targets = [window, window.visualViewport];
		for (const target of targets) target?.addEventListener('resize', place);
		return () => {
			for (const target of targets) target?.removeEventListener('resize', place);
		};
	}, [open]);

	return (
		<>
			{/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own border and minimum width */}
			<div
				ref={barRef}
				role="group"
				aria-label={t('menu.reactGroup')}
				className={cn(
					'grid shrink-0 grid-cols-[repeat(7,44px)] gap-x-[clamp(0px,(100vw-348px)/6,4px)] glass [--glass:color-mix(in_oklab,var(--popover)_92%,transparent)] rounded-[30px] p-2 transition-[opacity,transform] group-data-ending-style/menu:scale-75 group-data-ending-style/menu:opacity-0 group-data-starting-style/menu:scale-50 group-data-starting-style/menu:opacity-0 max-[359px]:grid-cols-[repeat(4,44px)] max-[359px]:gap-1',
					spring,
					leaving,
					isOwn ? 'origin-bottom-right' : 'origin-bottom-left',
				)}
			>
				{QUICK_REACTIONS.map((emoji) => {
					const mine = reactions.some((reaction) => reaction.emoji === emoji && reaction.mine);
					return (
						<Button
							key={emoji}
							variant="ghost"
							aria-label={t(mine ? 'menu.reactionRemove' : 'menu.reactWith', { emoji })}
							className={cn(EMOJI_BUTTON, 'text-[30px]', mine && 'bg-brand hover:bg-brand')}
							onClick={() => onReact(emoji, mine)}
						>
							{emoji}
						</Button>
					);
				})}
				<Button
					variant="secondary"
					aria-label={t('menu.moreReactions')}
					className={cn(EMOJI_BUTTON, 'max-[359px]:col-span-2')}
					onClick={onMoreReactions}
				>
					<PlusIcon aria-hidden className="size-6" />
				</Button>
			</div>

			<div
				ref={bubbleRef}
				aria-hidden
				inert
				className={cn(
					styles.lifted,
					'isolate flex min-w-0 shrink-0 flex-col scale-[1.03] transition-transform duration-[190ms] ease-[cubic-bezier(0.2,0.9,0.25,1)] group-data-ending-style/menu:translate-y-(--from) group-data-ending-style/menu:scale-100 group-data-starting-style/menu:translate-y-(--from) group-data-starting-style/menu:scale-100 data-cut:overflow-hidden data-cut:mask-[linear-gradient(#000_calc(100%-3rem),transparent)] motion-reduce:scale-100 motion-reduce:transition-none',
					leaving,
					isOwn ? 'origin-right items-end' : 'origin-left items-start',
				)}
			>
				{bubble}
			</div>

			<div
				ref={cardRef}
				className={cn(
					'isolate w-[14.75rem] max-w-full shrink-0 overflow-hidden glass [--glass:color-mix(in_oklab,var(--popover)_92%,transparent)] rounded-[1.5rem] px-[16px] py-0.5 transition-[opacity,transform] group-data-ending-style/menu:scale-90 group-data-ending-style/menu:opacity-0 group-data-starting-style/menu:scale-75 group-data-starting-style/menu:opacity-0',
					spring,
					leaving,
					isOwn ? 'origin-top-right' : 'origin-top-left',
				)}
			>
				<ActionRow icon={ChatIcon} onClick={onReply}>
					{t('menu.reply')}
				</ActionRow>
				{onCopy && (
					<ActionRow icon={CopyIcon} onClick={onCopy}>
						{t('menu.copy')}
					</ActionRow>
				)}
				{onReuse && (
					<ActionRow icon={ForwardIcon} onClick={onReuse}>
						{t('menu.reuse')}
					</ActionRow>
				)}
				{onEdit && (
					<ActionRow icon={PencilIcon} onClick={onEdit}>
						{hasDraft ? t('menu.editDraft') : t('menu.edit')}
					</ActionRow>
				)}
				{onDelete && (
					<ActionRow icon={TrashIcon} onClick={onDelete} className="text-destructive-text">
						{t('menu.delete')}
					</ActionRow>
				)}
				{(reactions.length > 0 || isOwn) && (
					<ul className="flex flex-col gap-1.5 py-3 text-meta text-muted-foreground">
						{reactions.map((reaction) => (
							<li key={reaction.emoji} className="[overflow-wrap:anywhere]">
								{reaction.emoji}{' '}
								{reactorNames(reaction.memberIds, members, identity.memberId, words)}
							</li>
						))}
						{isOwn && (
							<li className="flex items-center gap-2">
								{readBy.length > 0 && (
									<span aria-hidden className="flex shrink-0">
										{readBy.map((name) => (
											<MemberAvatar
												key={name}
												name={name}
												size={20}
												className="ring-2 ring-popover not-first:-ms-1.5"
											/>
										))}
									</span>
								)}
								<span className="min-w-0 [overflow-wrap:anywhere]">
									{readByAll
										? t('bubble.readAll')
										: readBy.length > 0
											? t('bubble.readSome', { names: readBy.join(', ') })
											: t('bubble.unread')}
								</span>
							</li>
						)}
					</ul>
				)}
			</div>
		</>
	);
}

function ActionRow({
	icon: Icon,
	onClick,
	className,
	children,
}: {
	icon: Icon;
	onClick: () => void;
	className?: string;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			tabIndex={0}
			onClick={onClick}
			className={cn(
				// Sides and icon keep their size with large text, so that "Bearbeiten" fits on one line.
				'relative flex min-h-13 w-full items-center gap-[14px] text-start text-base font-medium outline-none before:absolute before:inset-x-[-16px] before:inset-y-0 before:-z-1 active:before:bg-foreground/8 focus-visible:before:inset-ring-2 focus-visible:before:inset-ring-ring',
				className,
			)}
		>
			<Icon aria-hidden className="size-[22px] shrink-0" />
			<span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
		</button>
	);
}
