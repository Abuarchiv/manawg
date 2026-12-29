import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Image, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
	FadeInDown,
	FadeOut,
	useAnimatedStyle,
	useSharedValue,
	withTiming,
	ZoomIn,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { isSingleEmoji } from '@/features/chat/chat-pure';
import { reactorNames } from '@/features/chat/chat-reactions';
import { type StoryReply, storyPicture, writtenText } from '@/features/chat/chat-story';
import { extractLinks } from '@/features/chat/chat-text';
import type { BubbleMessage, ReactionSummary } from '@/features/chat/chat-types';
import { clockTime, MessageWords, useChatColors } from '~/components/chat-parts';
import { Glyph, type GlyphName } from '~/components/glyph';
import { ThingTile } from '~/components/thing';
import { Button, LONG_PRESS_MS, MemberAvatar, Typography } from '~/components/ui';
import { API_URL } from '~/lib/config';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { useNameInk } from '~/lib/people';
import { FACE, FONT, useColors } from '~/lib/theme';

/** A second tap within this time likes the message instead of opening its menu. */
const DOUBLE_TAP_MS = 280;
export const HEART = '❤️';
/** The finger has to pull a message this far before it lets go for a reply. */
const REPLY_AT = 44;
const REPLY_MAX = 64;
/** The time has one line, and a narrow phone no more room for it. */
const TIME_SCALE = 1.6;
/** A message younger than this when it first shows was just sent or received and comes in. */
const FRESH_MS = 10_000;

export type BubblePerson = { id: string; name: string };

export type ChatBubbleProps = {
	message: BubbleMessage;
	/** What the message says, or that its text is hidden. */
	text: string;
	senderName: string;
	isOwn: boolean;
	startsRun: boolean;
	endsRun: boolean;
	people: readonly BubblePerson[];
	viewerId: string;
	/** The message it answers; `message` is null when that lies in an older page. */
	quote: { message: BubbleMessage | null; senderName: string; text: string } | null;
	/** Set when it answers something from the start page of the web app. */
	story: StoryReply | null;
	reactions: readonly ReactionSummary[];
	/** The emoji whose change is on its way. */
	pendingEmoji: string | undefined;
	/** Own messages: who has read this one. */
	readBy: readonly string[];
	readByAll: boolean;
	/** The newest own message shows the faces of who has read it. */
	showsReadBy: boolean;
	/** It goes out by itself as soon as there is a connection. */
	waits: boolean;
	onMenu: () => void;
	onReact: (emoji: string) => void;
	onReply: () => void;
	onJump: () => void;
	onRetry: () => void;
	onTakeBack: () => void;
};

/** One message: its bubble with everything on it, and what one can do by touching it. */
export function ChatBubble(props: ChatBubbleProps) {
	const { message, senderName, isOwn, endsRun, reactions, pendingEmoji } = props;
	const t = useT();
	const colors = useColors();
	const [fresh] = useState(() => Date.now() - Date.parse(message.createdAt) < FRESH_MS);
	const sent = !message.outgoing && !message.deletedAt;
	const showsReactions = sent && (reactions.length > 0 || pendingEmoji !== undefined);
	return (
		<Animated.View
			{...(fresh ? { entering: FadeInDown.duration(170) } : {})}
			style={{ paddingTop: props.startsRun ? 14 : 3 }}
		>
			<SwipeToReply enabled={sent} onReply={props.onReply}>
				<View style={styles.row}>
					<View style={{ width: FACE.reply, justifyContent: 'flex-end' }}>
						{!isOwn && endsRun ? (
							// Level with the bubble, not with the reactions hanging from it.
							<View style={showsReactions && { marginBottom: 15 }}>
								<MemberAvatar name={senderName} size={FACE.reply} />
							</View>
						) : null}
					</View>
					<View style={[styles.column, { alignItems: isOwn ? 'flex-end' : 'flex-start' }]}>
						{message.deletedAt ? (
							<View style={[styles.deleted, { borderColor: colors.input }]}>
								<Typography variant="meta" color="mutedForeground">
									{t('chat.deleted')}
								</Typography>
							</View>
						) : (
							<Bubble {...props} />
						)}
						{showsReactions ? <Reactions {...props} /> : null}
						{message.outgoing?.status === 'failed' ? <Unsent {...props} /> : null}
						{props.showsReadBy && props.readBy.length > 0 ? <ReadBy {...props} /> : null}
					</View>
				</View>
			</SwipeToReply>
		</Animated.View>
	);
}

/** Pulls the row to the right; let go far enough, the message is answered. */
function SwipeToReply({
	enabled,
	onReply,
	children,
}: {
	enabled: boolean;
	onReply: () => void;
	children: ReactNode;
}) {
	const colors = useColors();
	const { bubble } = useChatColors();
	const pull = useSharedValue(0);
	const pan = usePanGesture({
		enabled,
		activeOffsetX: 16,
		failOffsetY: [-12, 12],
		onUpdate: ({ translationX }) => {
			'worklet';
			const next = Math.min(Math.max(translationX - 16, 0), REPLY_MAX);
			if (next >= REPLY_AT && pull.get() < REPLY_AT) scheduleOnRN(tapFeedback);
			pull.set(next);
		},
		onDeactivate: () => {
			'worklet';
			if (pull.get() >= REPLY_AT) scheduleOnRN(onReply);
		},
		onFinalize: () => {
			'worklet';
			pull.set(withTiming(0, { duration: 180 }));
		},
	});
	const row = useAnimatedStyle(() => ({ transform: [{ translateX: pull.get() }] }));
	const sign = useAnimatedStyle(() => ({ opacity: Math.min(1, pull.get() / REPLY_AT) }));
	return (
		<GestureDetector gesture={pan}>
			<View collapsable={false}>
				<Animated.View
					pointerEvents="none"
					style={[styles.replySign, { backgroundColor: bubble }, sign]}
				>
					<Glyph name="reply" size={20} color={colors.foreground} />
				</Animated.View>
				<Animated.View style={row}>{children}</Animated.View>
			</View>
		</GestureDetector>
	);
}

function Bubble({
	message,
	text,
	senderName,
	isOwn,
	startsRun,
	endsRun,
	people,
	viewerId,
	quote,
	story,
	reactions,
	pendingEmoji,
	readByAll,
	waits,
	onMenu,
	onReact,
	onReply,
	onJump,
}: ChatBubbleProps) {
	const t = useT();
	const colors = useColors();
	const look = useChatColors();
	const ink = useNameInk(senderName);
	const names = people.map((person) => person.name);
	const ownName = people.find((person) => person.id === viewerId)?.name ?? '';
	const [heart, setHeart] = useState(false);
	const tapped = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const typing = useRef(false);
	useEffect(() => () => clearTimeout(tapped.current), []);
	useEffect(() => {
		if (!heart) return;
		const timer = setTimeout(() => setHeart(false), 600);
		return () => clearTimeout(timer);
	}, [heart]);

	const emoji = !message.imageUrl && isSingleEmoji(text);
	const showsName = !isOwn && startsRun;
	const time = clockTime(message.createdAt);
	const [icon, status]: [GlyphName, string] =
		message.outgoing?.status === 'failed' && !waits
			? ['alert', t('chat.bubble.failed')]
			: message.outgoing
				? ['clock', t('chat.bubble.sending')]
				: readByAll
					? ['read', t('chat.bubble.readAll')]
					: ['check', t('chat.bubble.sent')];
	const meta = message.editedAt ? `${t('chat.bubble.edited')} ${time}` : time;
	const green = isOwn && !emoji;
	const words = green ? colors.onBrand : colors.foreground;
	const quiet = green ? `${colors.onBrand}d9` : colors.mutedForeground;
	const links = extractLinks(text);

	function press() {
		if (message.outgoing) return;
		if (tapped.current !== undefined) {
			clearTimeout(tapped.current);
			tapped.current = undefined;
			setHeart(!reactions.some((reaction) => reaction.emoji === HEART && reaction.mine));
			return onReact(HEART);
		}
		tapped.current = setTimeout(() => {
			tapped.current = undefined;
			// While someone writes, a tap only puts the keyboard away.
			if (typing.current) Keyboard.dismiss();
			else onMenu();
		}, DOUBLE_TAP_MS);
	}

	function hold() {
		if (message.outgoing) return;
		tapFeedback();
		onMenu();
	}

	return (
		<View style={{ maxWidth: '100%', alignItems: isOwn ? 'flex-end' : 'flex-start' }}>
			{story ? <Story story={story} isOwn={isOwn} toViewer={story.name === ownName} /> : null}
			<Pressable
				accessibilityRole={message.outgoing ? 'text' : 'button'}
				accessibilityLabel={[
					isOwn ? t('chat.bubble.you') : senderName,
					quote && `${t('chat.composer.replyTo', { name: quote.senderName })}: ${quote.text}`,
					message.imageUrl && t('chat.view.imagePreview'),
					text,
					meta,
					isOwn && status,
				]
					.filter(Boolean)
					.join(', ')}
				accessibilityActions={
					message.outgoing
						? []
						: [
								{ name: 'reply', label: t('chat.menu.reply') },
								...(quote ? [{ name: 'jump', label: t('chat.menu.jumpToQuote') }] : []),
								...links.map((link) => ({ name: link, label: link })),
							]
				}
				onAccessibilityAction={({ nativeEvent: { actionName } }) => {
					if (actionName === 'reply') onReply();
					else if (actionName === 'jump') onJump();
					else openLink(actionName);
				}}
				onPressIn={() => {
					typing.current = Keyboard.isVisible();
				}}
				onPress={press}
				onLongPress={hold}
				delayLongPress={LONG_PRESS_MS}
				style={[
					styles.bubble,
					{ backgroundColor: green ? colors.brand : isOwn ? `${colors.brand}33` : look.bubble },
					endsRun && (isOwn ? { borderBottomRightRadius: 6 } : { borderBottomLeftRadius: 6 }),
					(reactions.length > 0 || pendingEmoji) && { paddingBottom: 6 },
				]}
			>
				{showsName ? (
					<Text numberOfLines={1} style={[styles.name, { color: ink }]}>
						{senderName}
					</Text>
				) : null}
				{quote ? <Quote quote={quote} names={names} onGreen={green} onJump={onJump} /> : null}
				{message.imageUrl ? (
					<Image
						source={{ uri: new URL(message.imageUrl, API_URL).href }}
						accessibilityIgnoresInvertColors
						style={styles.image}
					/>
				) : null}
				<View style={styles.words}>
					<Text style={[emoji ? styles.emoji : styles.text, { color: words }]}>
						<MessageWords body={text} names={names} ownName={ownName} onOwn={green} onHold={hold} />
						{/* Keeps the room of the time below free: behind the last words, or on a line of its own. */}
						<Text
							maxFontSizeMultiplier={TIME_SCALE}
							style={styles.room}
						>{` \u00a0${meta.replace(/ /g, '\u00a0')}${isOwn ? 'MM' : ''}`}</Text>
					</Text>
					<View style={styles.meta}>
						<Text maxFontSizeMultiplier={TIME_SCALE} style={[styles.time, { color: quiet }]}>
							{meta}
						</Text>
						{isOwn ? <Glyph name={icon} size={15} color={quiet} /> : null}
					</View>
				</View>
			</Pressable>
			{heart ? (
				<View pointerEvents="none" style={styles.heart}>
					<Animated.Text
						entering={ZoomIn.duration(180)}
						exiting={FadeOut.duration(240)}
						allowFontScaling={false}
						style={{ fontSize: 56 }}
					>
						{HEART}
					</Animated.Text>
				</View>
			) : null}
		</View>
	);
}

/** The message a reply answers, with a bar in the colour of who wrote it; a tap leads to it. */
function Quote({
	quote,
	names,
	onGreen,
	onJump,
}: {
	quote: NonNullable<ChatBubbleProps['quote']>;
	names: readonly string[];
	onGreen: boolean;
	onJump: () => void;
}) {
	const t = useT();
	const colors = useColors();
	const look = useChatColors();
	const ink = useNameInk(quote.senderName);
	const accent = onGreen ? colors.onBrand : ink;
	return (
		<Pressable
			accessible={false}
			onPress={onJump}
			style={[styles.quote, { backgroundColor: onGreen ? '#ffffff26' : look.quote }]}
		>
			<View style={[styles.bar, { backgroundColor: accent }]} />
			<Text style={[styles.quoteName, { color: accent }]}>
				{quote.message ? quote.senderName : t('chat.menu.olderMessage')}
			</Text>
			{quote.message ? (
				<Text
					numberOfLines={3}
					style={[styles.quoteText, { color: onGreen ? colors.onBrand : colors.foreground }]}
				>
					{quote.message.deletedAt ? t('chat.deleted') : writtenText(quote.text, names)}
				</Text>
			) : null}
		</Pressable>
	);
}

/** What an answer from the start page is about, above its bubble. */
function Story({
	story,
	isOwn,
	toViewer,
}: {
	story: StoryReply;
	isOwn: boolean;
	toViewer: boolean;
}) {
	const t = useT();
	const colors = useColors();
	const thing = storyPicture(story.subject, locale);
	const line = { borderColor: colors.input };
	return (
		<View
			style={[
				styles.story,
				isOwn
					? [line, { flexDirection: 'row-reverse', borderRightWidth: 2, paddingRight: 10 }]
					: [line, { borderLeftWidth: 2, paddingLeft: 10 }],
			]}
		>
			{thing ? <ThingTile thing={thing} size={56} /> : null}
			<View style={{ flexShrink: 1 }}>
				<Typography variant="meta" color="mutedForeground" style={isOwn && { textAlign: 'right' }}>
					{toViewer
						? t('chat.composer.replyToYou')
						: t('chat.composer.replyTo', { name: story.name })}
				</Typography>
				<Typography variant="strong" numberOfLines={2} style={isOwn && { textAlign: 'right' }}>
					{story.subject}
				</Typography>
			</View>
		</View>
	);
}

/** One pill with all reactions over the lower edge; a tap on one joins in or takes the own one back. */
function Reactions({
	reactions,
	pendingEmoji,
	senderName,
	isOwn,
	people,
	viewerId,
	onReact,
}: ChatBubbleProps) {
	const t = useT();
	const colors = useColors();
	const look = useChatColors();
	const words = { you: t('chat.bubble.you'), former: t('chat.bubble.formerMember') };
	const isNew =
		pendingEmoji !== undefined && !reactions.some((reaction) => reaction.emoji === pendingEmoji);
	const total = reactions.reduce((sum, reaction) => sum + reaction.count, isNew ? 1 : 0);
	return (
		<View
			style={[
				styles.reactions,
				{ backgroundColor: look.bubble, borderColor: look.ground },
				isOwn ? { marginRight: 10 } : { marginLeft: 10 },
			]}
		>
			{reactions.map(({ emoji, mine, count, memberIds }) => (
				<Pressable
					key={emoji}
					accessibilityRole="button"
					accessibilityState={{ selected: mine }}
					accessibilityLabel={t(
						mine ? 'chat.bubble.reactionRemoveAria' : 'chat.bubble.reactionAddAria',
						{
							emoji,
							count: String(count),
							who: reactorNames(memberIds, people, viewerId, words),
							sender: senderName,
						},
					)}
					disabled={pendingEmoji !== undefined}
					hitSlop={{ top: 6, bottom: 14, left: 5, right: 5 }}
					onPress={() => onReact(emoji)}
					style={pendingEmoji === emoji && { opacity: 0.6 }}
				>
					<Text allowFontScaling={false} style={styles.reaction}>
						{emoji}
					</Text>
				</Pressable>
			))}
			{isNew ? (
				<Text allowFontScaling={false} style={[styles.reaction, { opacity: 0.6 }]}>
					{pendingEmoji}
				</Text>
			) : null}
			{total > 1 ? (
				<Text allowFontScaling={false} style={[styles.count, { color: colors.mutedForeground }]}>
					{total}
				</Text>
			) : null}
		</View>
	);
}

/** Below an own message the server does not have: why, and what one can do about it. */
function Unsent({ message, waits, onRetry, onTakeBack }: ChatBubbleProps) {
	const t = useT();
	const { bubble } = useChatColors();
	const { error } = message.outgoing ?? {};
	return (
		<View style={{ alignItems: 'flex-end', gap: 6, paddingTop: 6 }}>
			<Typography
				variant="meta"
				color={waits ? 'mutedForeground' : 'destructiveText'}
				accessibilityRole="alert"
				style={{ textAlign: 'right' }}
			>
				{waits ? t('chat.bubble.waiting') : error ? t(error) : t('chat.bubble.failed')}
			</Typography>
			<View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
				<Button
					variant="secondary"
					label={t('chat.bubble.change')}
					onPress={onTakeBack}
					style={{ backgroundColor: bubble }}
				/>
				{waits ? null : <Button label={t('chat.bubble.retry')} onPress={onRetry} />}
			</View>
		</View>
	);
}

function ReadBy({ readBy, readByAll }: ChatBubbleProps) {
	const t = useT();
	const { ground } = useChatColors();
	return (
		<View
			accessible
			accessibilityLabel={
				readByAll
					? t('chat.bubble.readAll')
					: t('chat.bubble.readSome', { names: readBy.join(', ') })
			}
			style={{ flexDirection: 'row', paddingTop: 6 }}
		>
			{readBy.map((name, index) => (
				<View key={name} style={index > 0 && { marginLeft: -4 }}>
					<MemberAvatar name={name} size={FACE.picture} ring={ground} />
				</View>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	row: { flexDirection: 'row', gap: 9, paddingHorizontal: 15 },
	column: { flex: 1, minWidth: 0 },
	replySign: {
		position: 'absolute',
		left: 12,
		top: '50%',
		marginTop: -18,
		width: 36,
		height: 36,
		borderRadius: 18,
		alignItems: 'center',
		justifyContent: 'center',
	},
	deleted: {
		maxWidth: 290,
		borderWidth: StyleSheet.hairlineWidth,
		borderRadius: 20,
		paddingHorizontal: 14,
		paddingVertical: 8,
	},
	bubble: { maxWidth: 290, borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
	name: {
		fontFamily: FONT.semibold,
		fontSize: 14,
		lineHeight: 18,
		paddingHorizontal: 13,
		paddingTop: 8,
		marginBottom: -6,
	},
	words: { paddingHorizontal: 13, paddingVertical: 8 },
	text: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 22 },
	emoji: { fontSize: 35, lineHeight: 42 },
	room: { fontFamily: FONT.regular, fontSize: 12, color: 'transparent' },
	meta: {
		position: 'absolute',
		right: 12,
		bottom: 7,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
	},
	time: { fontFamily: FONT.regular, fontSize: 12 },
	image: { width: 240, height: 180, margin: 5, marginBottom: 0, borderRadius: 15 },
	quote: {
		marginHorizontal: 8,
		marginTop: 8,
		borderRadius: 10,
		overflow: 'hidden',
		paddingVertical: 6,
		paddingLeft: 12,
		paddingRight: 10,
	},
	bar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3 },
	quoteName: { fontFamily: FONT.semibold, fontSize: 14, lineHeight: 18 },
	quoteText: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 18 },
	story: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		maxWidth: 290,
		marginTop: 10,
		marginBottom: 6,
	},
	reactions: {
		flexDirection: 'row',
		alignItems: 'center',
		flexWrap: 'wrap',
		marginTop: -12,
		maxWidth: 270,
		minHeight: 28,
		borderRadius: 14,
		borderWidth: 2,
		paddingHorizontal: 2,
	},
	reaction: { fontSize: 16, lineHeight: 24, minWidth: 34, textAlign: 'center' },
	count: { fontFamily: FONT.semibold, fontSize: 14, paddingRight: 9 },
	heart: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
