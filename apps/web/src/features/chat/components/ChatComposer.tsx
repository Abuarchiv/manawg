'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
	type ChangeEvent,
	type KeyboardEvent,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AtIcon, CloseIcon, SendIcon } from '@/components/ui/icons';
import { Textarea } from '@/components/ui/textarea';
import { removeDraft } from '@/core/offline/drafts';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { useKeyboardOpen } from '@/shared/lib/use-keyboard-open';
import { readChatDraft, writeChatDraft } from '../chat-draft';
import type { OutboxItem } from '../chat-outbox';
import { personStyle } from '../chat-person';
import { CHAT_BODY_MAX } from '../chat-pure';
import type { ChatMessageInput, PendingChatSendRequest } from '../chat-send';
import { detectMention, findMentions, type MentionTrigger } from '../chat-text';
import styles from './chat.module.css';
import {
	filterMentionMembers,
	MentionAutocomplete,
	type MentionMember,
	mentionOptionId,
} from './MentionAutocomplete';

interface ChatComposerProps {
	draftKey: string;
	members: MentionMember[];
	currentMemberId: string;
	replyToMessageId: string | null;
	replyFocusRequest?: number;
	replyToPreview: string | null;
	replyToSenderName: string | null;
	/** The viewer answers a message of their own. */
	replyToOwn: boolean;
	onClearReply: () => void;
	onRestoreReply: (id: string | null) => void;
	/** A message that failed and comes back to be changed. */
	returned: OutboxItem | null;
	/** `pending` belongs to an earlier send of the same words whose outcome is unknown. */
	onSend: (input: ChatMessageInput, pending: PendingChatSendRequest | null) => void;
	/** Offers first sentences while the chat is empty. */
	showStarters: boolean;
}

const STARTERS = ['starterShopping', 'starterCooking', 'starterHome'] as const;

export function ChatComposer({
	draftKey,
	members,
	currentMemberId,
	replyToMessageId,
	replyFocusRequest = 0,
	replyToPreview,
	replyToSenderName,
	replyToOwn,
	onClearReply,
	onRestoreReply,
	returned,
	onSend,
	showStarters,
}: ChatComposerProps) {
	const t = useTranslations('chat.composer');
	const tCommon = useTranslations('common');
	const keyboardOpen = useKeyboardOpen();
	/** Another page put something into the draft for the member to finish. */
	const comingToWrite = useSearchParams().has('write');
	const rootRef = useRef<HTMLDivElement | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const draftRef = useRef('');
	const pendingSendRef = useRef<PendingChatSendRequest | null>(null);
	const handledReplyFocusRequestRef = useRef(0);
	const [draft, setDraft] = useState('');
	const [draftHydrated, setDraftHydrated] = useState(false);
	const [draftStorageFailed, setDraftStorageFailed] = useState(false);
	const [mention, setMention] = useState<MentionTrigger | null>(null);
	const [mentionActiveIndex, setMentionActiveIndex] = useState(0);
	const mentionListboxId = 'mention-listbox';
	const visibleMembers = useMemo(
		() => members.filter((m) => m.id !== currentMemberId),
		[members, currentMemberId],
	);

	const mentionItems = useMemo(
		() => (mention === null ? [] : filterMentionMembers(visibleMembers, mention.query)),
		[mention, visibleMembers],
	);
	const mentionOpen = mentionItems.length > 0;
	const activeOptionId = mentionOpen
		? mentionOptionId(mentionListboxId, mentionActiveIndex)
		: undefined;
	useEffect(() => {
		const saved = readChatDraft(draftKey, CHAT_BODY_MAX);
		draftRef.current = saved.body;
		pendingSendRef.current = saved.pendingSend ?? null;
		setDraft(saved.body);
		onRestoreReply(saved.replyToMessageId);
		setDraftHydrated(true);
	}, [draftKey, onRestoreReply]);

	useEffect(() => {
		if (!returned) return;
		// What was typed in the meantime stays, below the words that come back.
		const body = [returned.input.body, draftRef.current].filter(Boolean).join('\n');
		draftRef.current = body;
		pendingSendRef.current = returned.pending;
		setDraft(body);
		onRestoreReply(returned.input.replyToMessageId);
		textareaRef.current?.focus({ preventScroll: true });
	}, [returned, onRestoreReply]);

	useEffect(() => {
		if (
			replyFocusRequest === 0 ||
			!draftHydrated ||
			handledReplyFocusRequestRef.current === replyFocusRequest
		)
			return;
		const textarea = textareaRef.current;
		if (!textarea) return;
		handledReplyFocusRequestRef.current = replyFocusRequest;
		textarea.focus({ preventScroll: true });
		const cursor = textarea.value.length;
		textarea.setSelectionRange(cursor, cursor);
	}, [draftHydrated, replyFocusRequest]);

	useEffect(() => {
		const textarea = textareaRef.current;
		if (!comingToWrite || !draftHydrated || !textarea) return;
		textarea.focus({ preventScroll: true });
		textarea.setSelectionRange(textarea.value.length, textarea.value.length);
	}, [comingToWrite, draftHydrated]);

	useEffect(() => {
		if (!draftHydrated) return;
		if (!draft && !replyToMessageId) {
			removeDraft(draftKey);
			setDraftStorageFailed(false);
			return;
		}
		setDraftStorageFailed(!writeChatDraft(draftKey, { body: draft, replyToMessageId }));
	}, [draft, draftHydrated, draftKey, replyToMessageId]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: mentionItems identity change is the correct trigger
	useEffect(() => {
		setMentionActiveIndex(0);
	}, [mentionItems]);

	function handleChange(e: ChangeEvent<HTMLTextAreaElement>): void {
		const value = e.target.value;
		draftRef.current = value;
		setDraft(value);
		const cursor = e.target.selectionStart ?? value.length;
		setMention(detectMention(value, cursor));
	}

	function startWith(text: string): void {
		draftRef.current = text;
		setDraft(text);
		textareaRef.current?.focus();
	}

	function startMention(): void {
		const next = `${draftRef.current}@`;
		draftRef.current = next;
		setDraft(next);
		setMention(detectMention(next, next.length));
		textareaRef.current?.focus();
	}

	function insertMention(member: MentionMember): void {
		if (!mention || !textareaRef.current) return;
		const value = textareaRef.current.value;
		const before = value.slice(0, mention.startIndex);
		const after = value.slice(mention.startIndex + 1 + mention.query.length);
		const insertion = `@${member.name} `;
		const next = `${before}${insertion}${after}`;
		if (next.length > CHAT_BODY_MAX) return;
		draftRef.current = next;
		setDraft(next);
		setMention(null);
		const nextCursor = before.length + insertion.length;
		queueMicrotask(() => {
			const el = textareaRef.current;
			if (!el) return;
			el.focus();
			el.setSelectionRange(nextCursor, nextCursor);
		});
	}

	function submit(): void {
		const text = draftRef.current.trim();
		if (text.length === 0 || text.length > CHAT_BODY_MAX) return;
		haptic('selection');
		// Same matcher as the display (longest name first), over all names so that the sender's own
		// "Anna Lena" cannot turn into a mention of member "Anna".
		const matchedNames = new Set(
			findMentions(
				text,
				members.map((m) => m.name),
			).map((match) => match.name),
		);
		onSend(
			{
				body: text,
				mentionMemberIds: visibleMembers.filter((m) => matchedNames.has(m.name)).map((m) => m.id),
				replyToMessageId,
			},
			pendingSendRef.current,
		);
		draftRef.current = '';
		pendingSendRef.current = null;
		setDraft('');
		setMention(null);
		onClearReply();
	}

	function onKey(e: KeyboardEvent<HTMLTextAreaElement>): void {
		if (e.nativeEvent.isComposing) return;
		if (mentionOpen) {
			if (e.key === 'ArrowDown') {
				e.preventDefault();
				setMentionActiveIndex((current) => (current + 1) % mentionItems.length);
				return;
			}
			if (e.key === 'ArrowUp') {
				e.preventDefault();
				setMentionActiveIndex((current) => (current === 0 ? mentionItems.length - 1 : current - 1));
				return;
			}
			if (e.key === 'Enter' || e.key === 'Tab') {
				e.preventDefault();
				const target = mentionItems[mentionActiveIndex];
				if (target) insertMention(target);
				return;
			}
			if (e.key === 'Escape') {
				e.preventDefault();
				setMention(null);
				return;
			}
		}
		if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			submit();
		}
	}

	// Toasts read --thumb-action-space so they stack above the composer instead of covering it.
	useLayoutEffect(() => {
		const root = rootRef.current;
		if (!root) return;
		const doc = document.documentElement;
		const sync = () =>
			doc.style.setProperty('--thumb-action-space', `${root.getBoundingClientRect().height + 8}px`);
		sync();
		const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync);
		observer?.observe(root);
		return () => {
			observer?.disconnect();
			doc.style.removeProperty('--thumb-action-space');
		};
	}, []);

	const replyName = replyToSenderName ?? tCommon('unknownPerson');
	const hasText = draft.trim().length > 0;
	return (
		<div
			ref={rootRef}
			data-chat-composer
			className={cn(
				'@container pointer-events-none absolute inset-x-0 bottom-0 z-2 flex flex-col gap-2 px-3 pt-2 *:pointer-events-auto',
				keyboardOpen ? 'pb-2' : 'pb-[calc(var(--safe-area-bottom,0px)+0.625rem)]',
			)}
		>
			{draftStorageFailed && (
				// Scrolls internally so the history stays visible at large font sizes.
				<div className="max-h-[25dvh] overflow-y-auto">
					<Alert>
						<AlertDescription>{t('draftFailed')}</AlertDescription>
					</Alert>
				</div>
			)}
			{showStarters && draftHydrated && !draft && (
				<div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none]">
					{STARTERS.map((starter) => (
						<Button
							key={starter}
							type="button"
							variant="ghost"
							className="glass min-h-11 shrink-0 rounded-full px-4"
							onClick={() => startWith(t(starter))}
						>
							{t(starter)}
						</Button>
					))}
				</div>
			)}
			<MentionAutocomplete
				listboxId={mentionListboxId}
				items={mentionItems}
				activeIndex={mentionActiveIndex}
				onSelect={insertMention}
				onHoverIndex={setMentionActiveIndex}
			/>
			{/* One capsule for everything that belongs to the message being written. */}
			<div className="glass flex min-w-0 flex-col rounded-[1.625rem] p-1 has-[textarea:focus-visible]:ring-1 has-[textarea:focus-visible]:ring-foreground/20">
				{replyToMessageId && (
					<div
						style={personStyle(replyName)}
						className={cn(
							styles.person,
							'mb-1 flex items-center gap-2 overflow-hidden rounded-[1.375rem] bg-foreground/6 ps-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:[animation-duration:150ms]',
						)}
					>
						<div className="my-2 min-w-0 flex-1 border-s-[3px] border-(--name) ps-2.5 text-sm leading-[1.1875rem]">
							<p className="line-clamp-2 font-bold text-(--name) [overflow-wrap:anywhere]">
								{replyToOwn ? t('replyToYou') : t('replyTo', { name: replyName })}
							</p>
							<p className="truncate text-muted-foreground">{replyToPreview ?? '…'}</p>
						</div>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="size-11 shrink-0"
							onClick={onClearReply}
							aria-label={t('cancelReply')}
						>
							<CloseIcon aria-hidden className="size-5" />
						</Button>
					</div>
				)}
				<div
					className={cn(
						'flex items-end justify-end',
						// With very large text the words get the full width and the button a line of its own.
						hasText && '@max-[16rem]:flex-wrap',
					)}
				>
					{visibleMembers.length > 0 && (
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onMouseDown={(event) => event.preventDefault()}
							onClick={startMention}
							disabled={!draftHydrated}
							aria-label={t('mentionAria')}
							className={cn('size-11 shrink-0', hasText && '@max-[16rem]:hidden')}
						>
							<AtIcon aria-hidden className="size-5.5" />
						</Button>
					)}
					<Textarea
						ref={textareaRef}
						value={draft}
						disabled={!draftHydrated}
						onChange={handleChange}
						onKeyDown={onKey}
						placeholder={t('placeholder')}
						maxLength={CHAT_BODY_MAX}
						rows={1}
						aria-label={t('inputAria')}
						aria-autocomplete="list"
						aria-controls={mentionOpen ? mentionListboxId : undefined}
						aria-activedescendant={activeOptionId}
						// One line while empty: with large text the wrapped placeholder would take the history's place.
						className={cn(
							'max-h-[min(8rem,20dvh)] min-h-11 min-w-0 flex-1 resize-none border-0 bg-transparent px-1.5 py-[0.6875rem] text-base leading-[1.375rem] placeholder:truncate placeholder-shown:h-11 placeholder-shown:overflow-hidden focus-visible:ring-0 disabled:bg-transparent',
							hasText && '@max-[16rem]:basis-full',
							visibleMembers.length === 0 && 'ps-3.5',
						)}
					/>
					{hasText && (
						<Button
							type="button"
							// Keeps the focus, and with it the keyboard, in the field.
							onMouseDown={(event) => event.preventDefault()}
							onClick={submit}
							aria-label={t('sendAria')}
							className="size-11 shrink-0 rounded-full bg-brand p-0 text-on-brand hover:bg-brand active:bg-brand motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-50 motion-safe:[animation-duration:180ms]"
						>
							<SendIcon aria-hidden className="size-6" />
						</Button>
					)}
				</div>
			</div>
		</div>
	);
}
