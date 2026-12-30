import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
	Clipboard,
	Image,
	Pressable,
	ScrollView,
	type ScrollViewInstance,
	TextInput,
	useWindowDimensions,
	View,
} from 'react-native';
import { relativeTimeMessage } from '@/core/utils/time';
import { boardThing, pickReactionOptions } from '@/features/announcements/announcement-card-model';
import { appointmentDate, splitAppointment } from '@/features/announcements/appointment';
import type {
	Announcement,
	AnnouncementComment,
} from '@/features/announcements/components/announcement-types';
import { COMMENT_MAX } from '@/features/announcements/constants';
import { extractLinks } from '@/features/chat/chat-text';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { isTopic, useTakers } from '~/components/board';
import { ChatMenu, type ChatMenuContent, type MenuAction } from '~/components/chat-menu';
import { MessageWords } from '~/components/chat-parts';
import { SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { Glyph } from '~/components/glyph';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { TakeOverButton } from '~/components/take-over';
import { Thing } from '~/components/thing';
import { Button, LONG_PRESS_MS, MemberAvatar, Tappable, Typography } from '~/components/ui';
import { API_URL } from '~/lib/config';
import { confirm, useKeepEntries } from '~/lib/confirm';
import { tapFeedback } from '~/lib/haptics';
import { useHiddenMembers } from '~/lib/hidden-members';
import { locale, useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { openReport } from '~/lib/open-report';
import { usePeople } from '~/lib/people';
import { pushTarget } from '~/lib/push-target';
import { useBoard, useChores, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { caret, FACE, FONT, RADIUS, TOUCH, useColors } from '~/lib/theme';
import { ackOf, useBoardActions } from '~/lib/use-board-actions';
import { useNow } from '~/lib/use-today';

const NOBODY: readonly string[] = [];
const nothing = () => {};

/** A post in full, with what it asks for and the replies to it. */
export default function PostSheet() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const t = useT();
	const board = useBoard();
	const found = board.data?.announcements.find((post) => post.id === id);
	// Stays on the sheet while it slides away after the post has left the board.
	const [shown, setShown] = useState(found);
	if (found && found !== shown) setShown(found);
	const post = found ?? shown;
	if (post) return <Post post={post} />;
	return (
		<Sheet title={t('pinboard.page.title')} close={t('shell.ui.close')}>
			<View style={SHEET_BODY}>
				<SheetFallback
					queries={[board]}
					lead={{ key: 'pinboard.load.board' }}
					gone="pinboard.errors.vanished"
				/>
			</View>
		</Sheet>
	);
}

function Post({ post }: { post: Announcement }) {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const flat = useFlat();
	const now = useNow();
	const show = useSnackbar();
	const close = useCloseSheet('/');
	const { find } = usePeople();
	const { hidden } = useHiddenMembers();
	const isAdmin = useMembers().data?.viewerIsAdmin === true;
	const { busy, resolve, togglePinned, remove, reply, removeReply } = useBoardActions(close);
	const [menu, setMenu] = useState<ChatMenuContent | null>(null);
	const scroll = useRef<ScrollViewInstance>(null);
	/** A reply was sent, and the list is about to grow by it. */
	const sent = useRef(false);

	const isOwn = post.authorMemberId === flat.memberId;
	const canModerate = isOwn || isAdmin;
	const author = find(post.authorMemberId)?.name ?? t('common.unknownPerson');
	const { text, appointment } = splitAppointment(post.content.trim());

	const copy = (words: string): MenuAction => ({
		icon: 'copy',
		label: t('pinboard.card.copy'),
		onPress: () => {
			Clipboard.setString(words);
			show({ text: t('pinboard.card.copied') });
		},
	});

	function openPostMenu() {
		const actions: MenuAction[] = [];
		if (!hidden.has(post.authorMemberId)) {
			actions.push(copy(post.content));
			if (canModerate && post.source === 'manual')
				actions.push({
					icon: 'pencil',
					label: t('pinboard.card.edit'),
					onPress: () => router.navigate({ pathname: '/new-post', params: { id: post.id } }),
				});
		}
		if (canModerate)
			actions.push({
				icon: 'pin',
				label: t(post.pinnedAt ? 'pinboard.card.unpin' : 'pinboard.card.pin'),
				onPress: () => void togglePinned(post),
			});
		// Whoever wrote a topic or took it on has a button for this.
		const hasButton =
			isTopic(post) && (isOwn || (post.source === 'manual' && post.myReactions.includes('take')));
		if (canModerate && post.status === 'open' && !hasButton)
			actions.push({
				icon: 'check',
				label: t('pinboard.card.resolve'),
				onPress: () => void resolve(post).then((done) => done && close()),
			});
		if (!isOwn)
			actions.push({
				icon: 'alert',
				label: t('native.report'),
				onPress: () => openReport('announcement', post.id),
			});
		if (canModerate)
			actions.push({
				icon: 'trash',
				label: t('pinboard.card.remove'),
				destructive: true,
				onPress: () =>
					confirm(t, {
						title: t('pinboard.delete.title'),
						body: t('pinboard.delete.body', { subject: text.slice(0, 80) }),
						action: t('pinboard.delete.remove'),
						onConfirm: () => void remove(post).then((done) => done && close()),
					}),
			});
		setMenu({ title: isOwn ? t('home.stories.you') : author, text, actions });
	}

	function openReplyMenu(comment: AnnouncementComment) {
		const actions = hidden.has(comment.memberId) ? [] : [copy(comment.content)];
		if (comment.memberId === flat.memberId || isAdmin)
			actions.push({
				icon: 'trash',
				label: t('pinboard.comment.remove'),
				destructive: true,
				onPress: () =>
					confirm(t, {
						title: t('pinboard.comment.removeTitle'),
						body: t('pinboard.comment.removeBody', {
							own: comment.memberId === flat.memberId ? 'yes' : 'no',
							author: comment.authorName,
							subject: comment.content.slice(0, 80),
						}),
						action: t('pinboard.comment.remove'),
						onConfirm: () => void removeReply(post, comment.id),
					}),
			});
		if (actions.length === 0) return;
		tapFeedback();
		setMenu({
			title: comment.memberId === flat.memberId ? t('home.stories.you') : comment.authorName,
			text: comment.content,
			actions,
		});
	}

	return (
		<Sheet
			title={t(`pinboard.kind.${post.kind}`)}
			close={t('shell.ui.close')}
			action={
				<Tappable
					accessibilityRole="button"
					accessibilityLabel={t('pinboard.card.actionsAria', { subject: text.slice(0, 80) })}
					onPress={openPostMenu}
					style={{
						width: TOUCH,
						height: TOUCH,
						borderRadius: TOUCH / 2,
						alignItems: 'center',
						justifyContent: 'center',
						backgroundColor: colors.secondary,
					}}
				>
					<Glyph name="more" size={20} color={colors.foreground} />
				</Tappable>
			}
			footer={
				<ReplyField
					subject={text.slice(0, 80)}
					busy={busy.includes(post.id)}
					onSend={async (words) => {
						sent.current = await reply(post, words);
						return sent.current;
					}}
				/>
			}
		>
			<ScrollView
				ref={scroll}
				style={{ flex: 1 }}
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="interactive"
				contentContainerStyle={SHEET_BODY}
				onContentSizeChange={() => {
					if (!sent.current) return;
					sent.current = false;
					scroll.current?.scrollToEnd();
				}}
			>
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
					<MemberAvatar name={author} size={FACE.row} />
					<View style={{ flex: 1, minWidth: 0 }}>
						<Typography variant="strong">{isOwn ? t('home.stories.you') : author}</Typography>
						<Typography variant="meta" color="mutedForeground">
							{t(relativeTimeMessage(post.createdAt, now, locale))}
						</Typography>
					</View>
					{post.pinnedAt ? (
						<View
							accessible
							accessibilityRole="image"
							accessibilityLabel={t('pinboard.card.pinned')}
						>
							<Glyph name="pin" size={20} color={colors.mutedForeground} />
						</View>
					) : null}
				</View>
				<Words post={post} text={text} />
				{appointment ? (
					<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
						<Glyph name="clock" size={20} color={colors.foreground} />
						<Typography variant="strong" style={{ flex: 1 }}>
							{dateTimeFormat(locale, {
								weekday: 'long',
								day: 'numeric',
								month: 'long',
								...(appointment.time ? { hour: 'numeric', minute: '2-digit' } : {}),
							}).format(appointmentDate(appointment))}
						</Typography>
					</View>
				) : null}
				<Asks post={post} isOwn={isOwn} onLeave={close} />
				{post.comments.length > 0 ? (
					<View style={{ gap: 16 }}>
						<Typography variant="heading" accessibilityRole="header">
							{t('pinboard.thread.title')}
						</Typography>
						{post.comments.map((comment) => (
							<Reply
								key={comment.id}
								comment={comment}
								now={now}
								onMenu={() => openReplyMenu(comment)}
							/>
						))}
					</View>
				) : null}
			</ScrollView>
			<ChatMenu content={menu} people={[]} viewerId={flat.memberId} onClose={() => setMenu(null)} />
		</Sheet>
	);
}

/** The text with the photo of what it is about, or the picture somebody added. */
function Words({ post, text }: { post: Announcement; text: string }) {
	const t = useT();
	const thing = boardThing(post, text, locale);
	return (
		<View style={{ gap: 16 }}>
			<View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16 }}>
				<Typography selectable style={{ flex: 1 }}>
					<MessageWords body={text} names={NOBODY} ownName="" onOwn={false} onHold={nothing} />
				</Typography>
				{thing ? <Thing thing={thing} box={FACE.portrait} /> : null}
			</View>
			{post.imageUrl ? (
				<Image
					source={{ uri: new URL(post.imageUrl, API_URL).href }}
					accessible
					accessibilityLabel={t('chat.view.imagePreview')}
					accessibilityIgnoresInvertColors
					resizeMode="cover"
					style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: RADIUS.card }}
				/>
			) : null}
		</View>
	);
}

/** What the post waits for: somebody takes it on, somebody closes it, or everybody has read it. */
function Asks({
	post,
	isOwn,
	onLeave,
}: {
	post: Announcement;
	isOwn: boolean;
	/** The post is off the board, and the sheet goes with it. */
	onLeave: () => void;
}) {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const flat = useFlat();
	const takers = useTakers()(post);
	const { busy: writing, react, tickOff, resolve } = useBoardActions(onLeave);
	const busy = writing.includes(post.id);
	// A request to swap a chore is answered at the chore, where taking it on also moves it.
	const source =
		post.source !== 'manual' && post.sourcePath
			? pushTarget(`/wg/${flat.code}${post.sourcePath}`)
			: null;
	const chore = useChores().data?.chores.find(({ id }) => source?.route === `/chore/${id}`);
	const offersChore = chore !== undefined && !isOwn && chore.assignedMemberId !== flat.memberId;
	const topic = isTopic(post);
	const isTaker = post.myReactions.includes('take');
	const options = pickReactionOptions(post, []);
	const offersTake = !source && !isOwn && !isTaker && options.includes('take');
	const canResolve = topic && (isOwn || (isTaker && !source));
	const ack = ackOf(post);
	const count = post.reactionCounts[ack] ?? 0;
	const acknowledged = post.myReactions.includes(ack);
	const leaves = !topic && !post.pinnedAt;
	// While somebody can take it on, nobody needs to say that they have seen it.
	const offersAck = !source && !isOwn && !options.includes('take');
	if (post.status !== 'open') {
		return (
			<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
				<Glyph name="check" size={20} color={colors.foreground} />
				<Typography variant="strong" style={{ flex: 1 }}>
					{t('pinboard.notices.resolved')}
				</Typography>
			</View>
		);
	}
	if (!takers && !source && !offersTake && !canResolve && !offersAck && count === 0) return null;
	return (
		<View style={{ gap: 12 }}>
			{takers ? (
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
					<View style={{ flexDirection: 'row' }}>
						{post.takers.slice(0, 3).map(({ memberId, name }, index) => (
							<View key={memberId} style={index > 0 && { marginLeft: -8 }}>
								<MemberAvatar name={name} size={FACE.reply} />
							</View>
						))}
					</View>
					<Typography variant="strong" style={{ flex: 1 }}>
						{takers}
					</Typography>
				</View>
			) : null}
			<View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
				{offersChore ? <TakeOverButton chore={chore} variant="primary" /> : null}
				{source && post.source !== 'manual' ? (
					<Button
						variant="secondary"
						label={t(`pinboard.source.${post.source}`)}
						onPress={() => router.navigate(source.route)}
					/>
				) : null}
				{offersTake ? (
					<Button
						label={t(
							post.takers.some(({ memberId }) => memberId !== flat.memberId)
								? 'pinboard.reaction.join'
								: 'pinboard.reaction.take',
						)}
						busy={busy}
						onPress={() => void react(post, 'take')}
					/>
				) : null}
				{canResolve ? (
					<Button
						label={t('pinboard.footer.resolve')}
						busy={busy}
						onPress={() => void resolve(post).then((done) => done && onLeave())}
					/>
				) : null}
				{isTaker ? (
					<Button
						variant="secondary"
						label={t('pinboard.card.untake')}
						disabled={busy}
						onPress={() => void react(post, 'take')}
					/>
				) : null}
				{offersAck ? (
					<Button
						variant={leaves ? 'primary' : 'secondary'}
						label={
							leaves && post.kind === 'info'
								? t('pinboard.reaction.check')
								: `${t(`pinboard.reaction.${ack}`)}${count > 0 ? ` ${count}` : ''}`
						}
						{...(acknowledged && !leaves
							? { leading: <Glyph name="check" size={16} color={colors.foreground} /> }
							: {})}
						selected={acknowledged && !leaves}
						busy={busy}
						onPress={() =>
							leaves ? void tickOff(post).then((done) => done && onLeave()) : void react(post, ack)
						}
					/>
				) : count > 0 ? (
					<Typography variant="meta" color="mutedForeground">
						{`${t(`pinboard.reaction.${ack}`)}: ${count}`}
					</Typography>
				) : null}
			</View>
		</View>
	);
}

/** One reply; a long press opens what can be done with it. */
function Reply({
	comment,
	now,
	onMenu,
}: {
	comment: AnnouncementComment;
	now: number;
	onMenu: () => void;
}) {
	const t = useT();
	const isOwn = comment.memberId === useFlat().memberId;
	const name = isOwn ? t('home.stories.you') : comment.authorName;
	const when = t(relativeTimeMessage(comment.createdAt, now, locale));
	return (
		<Pressable
			accessibilityLabel={`${name}, ${comment.content}, ${when}`}
			accessibilityActions={[
				{
					name: 'longpress',
					label: t('pinboard.comment.actionsAria', { subject: comment.content.slice(0, 80) }),
				},
				// The reply is one element for a screen reader, which hides the links in its words.
				...extractLinks(comment.content).map((link) => ({ name: link, label: link })),
			]}
			onAccessibilityAction={({ nativeEvent: { actionName } }) =>
				actionName === 'longpress' ? onMenu() : openLink(actionName)
			}
			onLongPress={onMenu}
			delayLongPress={LONG_PRESS_MS}
			style={{ flexDirection: 'row', gap: 12 }}
		>
			<MemberAvatar name={comment.authorName} size={FACE.reply} />
			<View style={{ flex: 1, minWidth: 0 }}>
				<Typography variant="meta" color="mutedForeground">
					<Typography variant="meta" style={{ fontFamily: FONT.semibold }}>
						{name}
					</Typography>
					{`  ${when}`}
				</Typography>
				<Typography>
					<MessageWords
						body={comment.content}
						names={NOBODY}
						ownName=""
						onOwn={false}
						onHold={onMenu}
					/>
				</Typography>
			</View>
		</Pressable>
	);
}

/** The field for a reply; the text stays until the server has it. */
function ReplyField({
	subject,
	busy,
	onSend,
}: {
	/** What is answered, for screen readers. */
	subject: string;
	busy: boolean;
	onSend: (text: string) => Promise<boolean>;
}) {
	const t = useT();
	const colors = useColors();
	const { fontScale } = useWindowDimensions();
	const [text, setText] = useState('');
	const words = text.trim();
	/** The field while it is empty; the button stands level with its one line. */
	const emptyHeight = Math.max(TOUCH, 22 + 22 * fontScale);
	useKeepEntries(words !== '');
	return (
		<View
			style={{
				flexDirection: 'row',
				alignItems: 'flex-end',
				borderRadius: 24,
				borderCurve: 'continuous',
				padding: 2,
				backgroundColor: colors.secondary,
			}}
		>
			<TextInput
				accessibilityLabel={t('pinboard.footer.replyAria', { subject })}
				placeholder={t('pinboard.footer.replyPlaceholder')}
				placeholderTextColor={colors.mutedForeground}
				{...caret(colors.foreground)}
				multiline
				maxLength={COMMENT_MAX}
				value={text}
				onChangeText={setText}
				style={[
					{
						flex: 1,
						minHeight: TOUCH,
						maxHeight: 132,
						paddingVertical: 11,
						paddingHorizontal: 16,
						fontFamily: FONT.regular,
						fontSize: 16,
						color: colors.foreground,
						textAlignVertical: 'center',
					},
					// As in the chat: an empty field on iOS measures itself too low for large text.
					text === '' && { height: emptyHeight },
				]}
			/>
			{words ? (
				<Tappable
					accessibilityRole="button"
					accessibilityLabel={t('pinboard.footer.send')}
					accessibilityState={{ busy, disabled: busy }}
					disabled={busy}
					onPress={() =>
						void onSend(words).then(
							(done) =>
								// What was typed while it was on its way stays.
								done &&
								setText((now) => (now.startsWith(text) ? now.slice(text.length).trimStart() : now)),
						)
					}
					style={{
						width: TOUCH,
						height: TOUCH,
						marginVertical: (emptyHeight - TOUCH) / 2,
						borderRadius: TOUCH / 2,
						alignItems: 'center',
						justifyContent: 'center',
						backgroundColor: colors.brand,
						opacity: busy ? 0.5 : 1,
					}}
				>
					<Glyph name="send" size={22} color={colors.onBrand} />
				</Tappable>
			) : null}
		</View>
	);
}
