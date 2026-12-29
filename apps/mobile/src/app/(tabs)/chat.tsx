import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clipboard, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SYSTEM_MESSAGE_KIND } from '@/core/feed-kinds';
import { canDeleteMessage, canEditMessage, countChatReaders } from '@/features/chat/chat-pure';
import type { PendingChatSendRequest } from '@/features/chat/chat-send';
import { parseStoryReply } from '@/features/chat/chat-story';
import type { BubbleMessage, ReactionSummary } from '@/features/chat/chat-types';
import type { Message } from '@/shared/i18n/message';
import { ChatBubble } from '~/components/chat-bubble';
import {
	ChatComposer,
	type ComposerHandle,
	type ComposerSubject,
} from '~/components/chat-composer';
import { ChatList, type ChatListHandle } from '~/components/chat-list';
import { ChatMenu, type ChatMenuContent, type MenuAction } from '~/components/chat-menu';
import { useChatColors } from '~/components/chat-parts';
import { ChatSystemMessage } from '~/components/chat-system';
import { InviteRow } from '~/components/invite-row';
import { LoadError, OwnFace } from '~/components/screen';
import { ChatSkeleton } from '~/components/skeleton';
import { useSnackbar } from '~/components/snackbar';
import { Thing } from '~/components/thing';
import { Typography } from '~/components/ui';
import { chatRows } from '~/lib/chat-rows';
import { confirm } from '~/lib/confirm';
import { errorFeedback, successFeedback, tapFeedback } from '~/lib/haptics';
import { useHiddenMembers, useShownText } from '~/lib/hidden-members';
import { useT } from '~/lib/i18n';
import { openReport } from '~/lib/open-report';
import { usePeople } from '~/lib/people';
import { useChatUnread, useMembers } from '~/lib/queries';
import { type Flat, useFlat } from '~/lib/session';
import { GUTTER, TOUCH } from '~/lib/theme';
import { useAnnounce } from '~/lib/use-announce';
import { useChatOutbox } from '~/lib/use-chat-outbox';
import { useChatRoom } from '~/lib/use-chat-room';

const NO_REACTIONS: readonly ReactionSummary[] = [];

/** The chat of the open flat; another flat, or another member in it, starts a room of its own. */
export default function Chat() {
	const flat = useFlat();
	return <Room key={flat.memberId} flat={flat} />;
}

function Room({ flat }: { flat: Flat }) {
	const t = useT();
	const router = useRouter();
	const show = useSnackbar();
	const { ground } = useChatColors();
	const viewerId = flat.memberId;
	const { people, find } = usePeople();
	const isAdmin = useMembers().data?.viewerIsAdmin === true;
	const { hidden } = useHiddenMembers();
	const shownText = useShownText();
	const room = useChatRoom(flat);
	const outbox = useChatOutbox({ flat, messages: room.messages, deliver: room.deliver });
	const { onScreen, messages, answers, markRead } = room;

	const composer = useRef<ComposerHandle>(null);
	const list = useRef<ChatListHandle>(null);
	const [atEnd, setAtEnd] = useState(true);
	const [subject, setSubject] = useState<{ kind: 'reply' | 'edit'; id: string } | null>(null);
	const [menu, setMenu] = useState<{ id: string; canEdit: boolean } | null>(null);
	const [reacting, setReacting] = useState<ReadonlyMap<string, string>>(new Map());
	const [quoteTarget, setQuoteTarget] = useState<string | null>(null);
	const { message: pushTarget } = useLocalSearchParams<{ message?: string }>();
	/** The words an edit has put aside. */
	const aside = useRef('');
	/** Of a message that came back to the field and may have reached the server after all. */
	const uncertain = useRef<PendingChatSendRequest | null>(null);

	const names = useMemo(() => people.map((person) => person.name), [people]);
	const others = people.filter((person) => person.active && person.id !== viewerId);
	const nameOf = (id: string | null) => find(id)?.name ?? t('common.unknownPerson');

	const shown = useMemo(() => [...messages, ...outbox.outgoing], [messages, outbox.outgoing]);
	const rows = useMemo(
		() =>
			chatRows(shown, {
				names,
				viewerId,
				firstUnreadId: room.firstUnreadId,
				hasMoreOlder: room.hasMoreOlder,
			}).reverse(),
		[shown, names, viewerId, room.firstUnreadId, room.hasMoreOlder],
	);
	const byId = useMemo(
		() => new Map([...room.quoted, ...shown].map((message) => [message.id, message])),
		[room.quoted, shown],
	);
	const lastOwnId = rows.find(
		({ message }) => message.senderMemberId === viewerId && !message.deletedAt && !message.outgoing,
	)?.message.id;

	// biome-ignore lint/correctness/useExhaustiveDependencies: every answer tries a lost receipt again
	useEffect(() => {
		if (onScreen && atEnd) void markRead();
	}, [onScreen, atEnd, messages, answers, markRead]);

	// Any answer of the server says that there is a connection again, also while another tab is open.
	const { dataUpdatedAt, refetch: recount } = useChatUnread();
	const { retryOffline } = outbox;
	// biome-ignore lint/correctness/useExhaustiveDependencies: see above
	useEffect(() => retryOffline(), [answers, dataUpdatedAt, retryOffline]);

	/** What a message says here: its own words, without the story it answers. */
	const storyOf = (message: BubbleMessage) => {
		if (message.replyToMessageId || hidden.has(message.senderMemberId ?? '')) return null;
		const story = parseStoryReply(message.body, names);
		// The subject may be words of the person it answers.
		const about = people.find((person) => person.name === story?.name);
		return story && { ...story, subject: shownText(about?.id ?? null, story.subject) };
	};
	const wordsOf = (message: BubbleMessage) =>
		shownText(message.senderMemberId, storyOf(message)?.reply ?? message.body ?? '');

	const newest = messages.at(-1);
	// Further up in the history, what comes in stays unread: the number on the tab follows at once.
	// biome-ignore lint/correctness/useExhaustiveDependencies: once per message that comes in
	useEffect(() => {
		if (onScreen && !atEnd) void recount();
	}, [newest?.id]);
	useAnnounce(
		onScreen && newest?.senderMemberId && newest.senderMemberId !== viewerId
			? `${nameOf(newest.senderMemberId)}: ${wordsOf(newest)}`
			: null,
	);

	function fail(failure: Message | null) {
		if (!failure) return;
		errorFeedback();
		show({ text: t(failure) });
	}

	async function react(messageId: string, emoji: string) {
		if (reacting.has(messageId)) return;
		const mine = room.reactions
			.get(messageId)
			?.some((reaction) => reaction.emoji === emoji && reaction.mine);
		tapFeedback();
		setReacting((all) => new Map(all).set(messageId, emoji));
		const failure = await (mine ? room.unreact : room.react)(messageId, emoji);
		setReacting((all) => new Map([...all].filter(([id]) => id !== messageId)));
		fail(failure);
	}

	function startReply(messageId: string) {
		// The words of an edit stay with it; those it had put aside come back.
		if (subject?.kind === 'edit') composer.current?.replace(aside.current);
		setSubject({ kind: 'reply', id: messageId });
		composer.current?.focus();
	}

	function startEdit(message: BubbleMessage) {
		const before = composer.current?.replace(wordsOf(message)) ?? '';
		if (subject?.kind !== 'edit') aside.current = before;
		setSubject({ kind: 'edit', id: message.id });
		composer.current?.focus();
	}

	function endEdit() {
		composer.current?.replace(aside.current);
		aside.current = '';
		setSubject(null);
	}

	async function saveEdit(message: BubbleMessage, text: string) {
		endEdit();
		const body = message.body ?? '';
		const own = wordsOf(message);
		// Unchanged words would mark the message as edited for no reason.
		if (text === own.trim()) return;
		// Mentions the story in front of the words, which stays as it was.
		const failure = await room.change(
			'edit',
			message.id,
			body.slice(0, -own.length || undefined) + text,
		);
		if (!failure) return;
		fail({ key: 'chat.errors.textKept', values: { error: failure } });
		aside.current = composer.current?.replace(text) ?? '';
		setSubject({ kind: 'edit', id: message.id });
	}

	function submit(text: string, mentionMemberIds: string[]) {
		const edited = subject?.kind === 'edit' ? byId.get(subject.id) : undefined;
		if (edited) return void saveEdit(edited, text);
		outbox.send(
			{ body: text, mentionMemberIds, replyToMessageId: subject?.id ?? null },
			uncertain.current,
		);
		uncertain.current = null;
		setSubject(null);
		list.current?.toNewest();
	}

	function takeBack(messageId: string) {
		const item = outbox.takeBack(messageId);
		if (!item) return;
		uncertain.current = item.pending;
		if (subject?.kind === 'edit') endEdit();
		setSubject(
			item.input.replyToMessageId ? { kind: 'reply', id: item.input.replyToMessageId } : null,
		);
		composer.current?.giveBack(item.input.body);
	}

	function menuOf(message: BubbleMessage, canEdit: boolean): ChatMenuContent {
		const isOwn = message.senderMemberId === viewerId;
		const words = wordsOf(message);
		const me = { id: viewerId, role: isAdmin ? 'admin' : null };
		const readBy = readersOf(message);
		const actions: MenuAction[] = [
			{ icon: 'reply', label: t('chat.menu.reply'), onPress: () => startReply(message.id) },
		];
		if (words && !hidden.has(message.senderMemberId ?? '')) {
			actions.push({
				icon: 'copy',
				label: t('chat.menu.copy'),
				onPress: () => {
					// ponytail: react-native's own clipboard is deprecated but there; expo-clipboard once it goes.
					Clipboard.setString(words);
					show({ text: t('chat.menu.copied') });
				},
			});
		}
		if (canEdit) {
			actions.push({
				icon: 'pencil',
				label: t('chat.menu.edit'),
				onPress: () => startEdit(message),
			});
		}
		if (!isOwn && message.senderMemberId) {
			actions.push({
				icon: 'alert',
				label: t('native.report'),
				onPress: () => openReport('message', message.id),
			});
		}
		if (canDeleteMessage(message, me)) {
			actions.push({
				icon: 'trash',
				label: t('chat.menu.delete'),
				destructive: true,
				onPress: () =>
					confirm(t, {
						title: t('chat.bubble.deleteTitle'),
						body: t('chat.bubble.deleteBody'),
						action: t('chat.bubble.deleteConfirm'),
						onConfirm: () =>
							void room.change('delete', message.id).then((failure) => {
								if (failure) fail(failure);
								else successFeedback();
							}),
					}),
			});
		}
		return {
			title: isOwn
				? t('chat.menu.ownTitle')
				: t('chat.menu.title', { name: nameOf(message.senderMemberId) }),
			text: words,
			reactions: room.reactions.get(message.id) ?? NO_REACTIONS,
			read: !isOwn
				? null
				: others.length > 0 && readBy.length >= others.length
					? t('chat.bubble.readAll')
					: readBy.length > 0
						? t('chat.bubble.readSome', { names: readBy.join(', ') })
						: t('chat.bubble.unread'),
			actions,
			onReact: (emoji) => void react(message.id, emoji),
		};
	}

	const readersOf = (message: BubbleMessage) =>
		others
			.filter((person) => countChatReaders(message.createdAt, room.reads, [person.id]) > 0)
			.map((person) => person.name);

	const target = quoteTarget ?? pushTarget ?? null;
	const onTargetShown = useCallback(() => {
		setQuoteTarget(null);
		if (pushTarget) router.setParams({ message: undefined });
	}, [pushTarget, router]);

	const about = subject ? byId.get(subject.id) : undefined;
	const composerSubject: ComposerSubject | null = subject && {
		kind: subject.kind,
		name: nameOf(about?.senderMemberId ?? null),
		title:
			subject.kind === 'edit'
				? t('chat.bubble.editAria')
				: about?.senderMemberId === viewerId
					? t('chat.composer.replyToYou')
					: t('chat.composer.replyTo', { name: nameOf(about?.senderMemberId ?? null) }),
		preview: about ? wordsOf(about) || t('chat.view.imagePreview') : '…',
	};
	const open = menu ? byId.get(menu.id) : undefined;
	const isEmpty = room.loaded && rows.length === 0;

	return (
		<KeyboardAvoidingView style={{ flex: 1, backgroundColor: ground }} behavior="padding">
			<SafeAreaView edges={['top']} style={{ flex: 1 }}>
				<View
					style={{
						flexDirection: 'row',
						alignItems: 'center',
						gap: 10,
						minHeight: TOUCH,
						paddingHorizontal: GUTTER,
						paddingTop: 8,
						paddingBottom: 8,
					}}
				>
					<Typography
						variant="title"
						accessibilityRole="header"
						numberOfLines={1}
						maxFontSizeMultiplier={1.4}
						style={{ flex: 1 }}
					>
						{t('shell.nav.chat')}
					</Typography>
					<OwnFace />
				</View>
				{room.refreshError && room.loaded ? (
					<Typography
						variant="meta"
						color="mutedForeground"
						accessibilityRole="alert"
						style={{ paddingHorizontal: GUTTER, paddingBottom: 8 }}
					>
						{t('chat.view.stale')}
					</Typography>
				) : null}
				{rows.length > 0 ? (
					<ChatList
						ref={list}
						rows={rows}
						rowKey={outbox.rowKey}
						viewerId={viewerId}
						firstUnreadId={room.firstUnreadId}
						fresh={room.fresh}
						hasMoreOlder={room.hasMoreOlder}
						older={room.older}
						target={target}
						onTargetShown={onTargetShown}
						onLoadOlder={room.loadOlder}
						onAtEnd={setAtEnd}
					>
						{({ message, startsRun, endsRun, compact }) => {
							if (message.kind === SYSTEM_MESSAGE_KIND) {
								return (
									<View style={{ paddingTop: 10 }}>
										<ChatSystemMessage message={message} viewerId={viewerId} compact={compact} />
									</View>
								);
							}
							const isOwn = message.senderMemberId === viewerId;
							const readBy = isOwn ? readersOf(message) : [];
							const answered = message.replyToMessageId
								? (byId.get(message.replyToMessageId) ?? null)
								: null;
							return (
								<ChatBubble
									message={
										hidden.has(message.senderMemberId ?? '')
											? { ...message, imageUrl: null }
											: message
									}
									text={wordsOf(message)}
									senderName={nameOf(message.senderMemberId)}
									isOwn={isOwn}
									startsRun={startsRun}
									endsRun={endsRun}
									people={people}
									viewerId={viewerId}
									quote={
										message.replyToMessageId
											? {
													message: answered,
													senderName: nameOf(answered?.senderMemberId ?? null),
													text: answered
														? wordsOf(answered) || t('chat.view.imagePreview')
														: t('chat.menu.olderMessage'),
												}
											: null
									}
									story={storyOf(message)}
									reactions={room.reactions.get(message.id) ?? NO_REACTIONS}
									pendingEmoji={reacting.get(message.id)}
									readBy={readBy}
									readByAll={others.length > 0 && readBy.length >= others.length}
									showsReadBy={message.id === lastOwnId}
									waits={outbox.waits(message.id)}
									onMenu={() =>
										setMenu({ id: message.id, canEdit: canEditMessage(message, { id: viewerId }) })
									}
									onReact={(emoji) => void react(message.id, emoji)}
									onReply={() => startReply(message.id)}
									onJump={() => setQuoteTarget(message.replyToMessageId)}
									onRetry={() => outbox.retry(message.id)}
									onTakeBack={() => takeBack(message.id)}
								/>
							);
						}}
					</ChatList>
				) : isEmpty ? (
					<Empty alone={others.length === 0} />
				) : room.refreshError ? (
					<View style={{ flex: 1, paddingHorizontal: GUTTER }}>
						<LoadError
							lead={{ key: 'chat.placeholder.loadFailed' }}
							seen={onScreen}
							onRetry={() => void room.refresh()}
						/>
					</View>
				) : (
					<ChatSkeleton />
				)}
				<ChatComposer
					ref={composer}
					viewerId={viewerId}
					others={others}
					names={names}
					subject={composerSubject}
					starters={isEmpty && others.length > 0}
					onCancel={() => (subject?.kind === 'edit' ? endEdit() : setSubject(null))}
					onType={room.markLively}
					onSubmit={submit}
				/>
			</SafeAreaView>
			<ChatMenu
				content={menu && open && !open.deletedAt ? menuOf(open, menu.canEdit) : null}
				people={people}
				viewerId={viewerId}
				onClose={() => setMenu(null)}
			/>
		</KeyboardAvoidingView>
	);
}

/** Before the first message: what the chat is for, or the invitation while nobody else is there. */
function Empty({ alone }: { alone: boolean }) {
	const t = useT();
	return (
		<ScrollView
			keyboardShouldPersistTaps="handled"
			alwaysBounceVertical={false}
			contentContainerStyle={{
				flexGrow: 1,
				justifyContent: 'center',
				alignItems: 'center',
				gap: 16,
				padding: GUTTER,
			}}
		>
			<Thing thing="mailbox" box={170} shadow />
			<Typography variant="card" accessibilityRole="header" style={{ textAlign: 'center' }}>
				{t('chat.placeholder.emptyTitle')}
			</Typography>
			{alone ? (
				<InviteRow text={t('chat.placeholder.aloneHint')} centered />
			) : (
				<Typography color="mutedForeground" style={{ textAlign: 'center' }}>
					{t('chat.placeholder.emptyHint')}
				</Typography>
			)}
		</ScrollView>
	);
}
