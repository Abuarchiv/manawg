import { useScrollToTop } from 'expo-router';
import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, type FlatListInstance, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { chatDayLabel } from '@/features/chat/chat-pure';
import { Pill, useChatColors } from '~/components/chat-parts';
import { Glyph } from '~/components/glyph';
import { Button, Tappable, Typography } from '~/components/ui';
import type { ChatRow } from '~/lib/chat-rows';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { FONT, TOUCH, useColors } from '~/lib/theme';
import { useToday } from '~/lib/use-today';

/** This close to the newest message, new ones keep the view at the end. */
const AT_END = 80;
/** Lets a page that has just loaded take its place before one of its messages is scrolled to. */
const JUMP_DELAY_MS = 120;
const HIGHLIGHT_MS = 2_000;

export type ChatListHandle = { toNewest: () => void };

/** The history: newest message at the bottom, older pages load on the way up. */
export function ChatList({
	ref,
	rows,
	rowKey,
	viewerId,
	firstUnreadId,
	fresh,
	hasMoreOlder,
	older,
	target,
	onTargetShown,
	onLoadOlder,
	onAtEnd,
	children,
}: {
	ref: Ref<ChatListHandle>;
	/** Newest first. */
	rows: readonly ChatRow[];
	rowKey: (messageId: string) => string;
	viewerId: string;
	firstUnreadId: string | null;
	/** The rows are up to date; before that, a message that is missing may still come. */
	fresh: boolean;
	hasMoreOlder: boolean;
	older: 'idle' | 'loading' | 'failed';
	/** The message to bring into view, from a notification or a tapped quote. */
	target: string | null;
	onTargetShown: () => void;
	onLoadOlder: () => void;
	onAtEnd: (atEnd: boolean) => void;
	children: (row: ChatRow) => ReactNode;
}) {
	const t = useT();
	const { ground } = useChatColors();
	const today = useToday();
	const list = useRef<FlatListInstance>(null);
	const [atEnd, setAtEnd] = useState(true);
	const [highlight, setHighlight] = useState<string | null>(null);
	/** How far up the view reaches. */
	const topVisible = useRef(0);
	const [onVisible] = useState(
		() =>
			({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
				topVisible.current = Math.max(0, ...viewableItems.map((item) => item.index ?? 0));
			},
	);

	const toNewest = (animated: boolean) => list.current?.scrollToOffset({ offset: 0, animated });
	useImperativeHandle(ref, () => ({
		// Without a movement: the row that comes in would stop it halfway.
		toNewest: () => toNewest(false),
	}));
	// The chat tab, tapped again. The list is upside down, so its top is the newest message.
	useScrollToTop(list);

	// With more news than fit on the screen, the history starts where they begin.
	const unreadIndex = rows.findIndex((row) => row.unread);
	const openedAt = useRef<string | null>(null);
	useEffect(() => {
		if (!firstUnreadId) {
			openedAt.current = null;
			return;
		}
		// A tapped notification leads to its message and stays there.
		if (target) openedAt.current = firstUnreadId;
		if (openedAt.current || unreadIndex < 0) return;
		openedAt.current = firstUnreadId;
		const timer = setTimeout(() => {
			if (unreadIndex > topVisible.current)
				list.current?.scrollToIndex({ index: unreadIndex, viewPosition: 1, animated: false });
		}, JUMP_DELAY_MS);
		return () => clearTimeout(timer);
	}, [firstUnreadId, unreadIndex, target]);

	const targetIndex = target ? rows.findIndex((row) => row.message.id === target) : -1;
	useEffect(() => {
		if (!target) return;
		const timer = setTimeout(() => {
			if (targetIndex >= 0) {
				list.current?.scrollToIndex({ index: targetIndex, viewPosition: 0.5, animated: true });
				setHighlight(target);
				onTargetShown();
			} else if (!fresh) return;
			else if (hasMoreOlder) {
				if (older === 'idle') onLoadOlder();
			}
			// Withdrawn, or older than the history goes.
			else onTargetShown();
		}, JUMP_DELAY_MS);
		return () => clearTimeout(timer);
	}, [target, targetIndex, fresh, hasMoreOlder, older, onLoadOlder, onTargetShown]);
	useEffect(() => {
		if (!highlight) return;
		const timer = setTimeout(() => setHighlight(null), HIGHLIGHT_MS);
		return () => clearTimeout(timer);
	}, [highlight]);

	const newestId = rows[0]?.message.id ?? null;
	const [seenId, setSeenId] = useState(newestId);
	if (atEnd && seenId !== newestId) setSeenId(newestId);
	const missed = rows
		.slice(
			0,
			Math.max(
				0,
				rows.findIndex((row) => row.message.id === seenId),
			),
		)
		.filter(({ message }) => message.senderMemberId && message.senderMemberId !== viewerId).length;

	return (
		<View style={{ flex: 1 }}>
			<FlatList
				ref={list}
				inverted
				data={rows}
				keyExtractor={(row) => rowKey(row.message.id)}
				renderItem={({ item: row }) => (
					<View>
						{row.day ? (
							<View style={{ paddingTop: 16, paddingBottom: 2, paddingHorizontal: 16 }}>
								<Pill>{t(chatDayLabel(row.day, new Date(today), locale))}</Pill>
							</View>
						) : null}
						{row.unread ? <UnreadLine count={row.unread.count} /> : null}
						{row.message.id === highlight ? <Highlight /> : null}
						{children(row)}
					</View>
				)}
				initialNumToRender={16}
				accessibilityLabel={t('chat.view.logAria')}
				keyboardDismissMode="on-drag"
				keyboardShouldPersistTaps="handled"
				maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: AT_END }}
				onScroll={({ nativeEvent }) => {
					const now = nativeEvent.contentOffset.y < AT_END;
					if (now === atEnd) return;
					setAtEnd(now);
					onAtEnd(now);
				}}
				scrollEventThrottle={32}
				onViewableItemsChanged={onVisible}
				onScrollToIndexFailed={({ index, averageItemLength }) => {
					// Its rows are not measured yet: go near them, then to the row itself.
					list.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
					setTimeout(
						() => list.current?.scrollToIndex({ index, viewPosition: 0.5, animated: false }),
						JUMP_DELAY_MS,
					);
				}}
				onEndReached={() => {
					if (hasMoreOlder && older === 'idle') onLoadOlder();
				}}
				onEndReachedThreshold={0.6}
				contentContainerStyle={{ paddingVertical: 10 }}
				ListFooterComponent={
					older === 'idle' ? undefined : <Older failed={older === 'failed'} onRetry={onLoadOlder} />
				}
			/>
			{/* Messages fade out at both ends instead of being cut off. */}
			<View
				pointerEvents="none"
				style={[
					styles.fade,
					{ top: 0, experimental_backgroundImage: `linear-gradient(${ground}, ${ground}00)` },
				]}
			/>
			<View
				pointerEvents="none"
				style={[
					styles.fade,
					{ bottom: 0, experimental_backgroundImage: `linear-gradient(${ground}00, ${ground})` },
				]}
			/>
			{atEnd ? null : <JumpButton missed={missed} onPress={() => toNewest(true)} />}
		</View>
	);
}

/** Where the messages begin that came since the last visit. */
function UnreadLine({ count }: { count: number | null }) {
	const t = useT();
	const colors = useColors();
	const line = { flex: 1, minWidth: 16, height: 1, backgroundColor: `${colors.foreground}33` };
	return (
		<View style={styles.unread}>
			<View style={line} />
			<Pill strong>
				{count === null ? t('chat.list.unread') : t('chat.list.unreadCount', { count })}
			</Pill>
			<View style={line} />
		</View>
	);
}

/** Shows for a moment which message the view has jumped to. */
function Highlight() {
	const colors = useColors();
	return (
		<Animated.View
			pointerEvents="none"
			entering={FadeIn.duration(160)}
			exiting={FadeOut.duration(600)}
			style={[StyleSheet.absoluteFill, { backgroundColor: `${colors.brand}40` }]}
		/>
	);
}

function Older({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
	const t = useT();
	const colors = useColors();
	const { bubble } = useChatColors();
	return (
		<View style={{ alignItems: 'center', gap: 8, padding: 16 }}>
			{failed ? (
				<>
					<Typography variant="meta" color="mutedForeground" accessibilityRole="alert">
						{t('chat.list.olderError')}
					</Typography>
					<Button
						variant="secondary"
						label={t('chat.list.retry')}
						onPress={onRetry}
						style={{ backgroundColor: bubble }}
					/>
				</>
			) : (
				<ActivityIndicator
					accessibilityLabel={t('chat.list.olderLoading')}
					color={colors.mutedForeground}
				/>
			)}
		</View>
	);
}

/** Over the history while scrolled up; counts what others wrote in the meantime. */
function JumpButton({ missed, onPress }: { missed: number; onPress: () => void }) {
	const t = useT();
	const colors = useColors();
	const { bubble } = useChatColors();
	return (
		<Animated.View
			entering={FadeIn.duration(120)}
			exiting={FadeOut.duration(120)}
			style={{ position: 'absolute', right: 12, bottom: 8 }}
		>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={
					missed > 0 ? t('chat.view.scrollEndNew', { count: missed }) : t('chat.view.scrollEnd')
				}
				onPress={() => {
					tapFeedback();
					onPress();
				}}
				style={[styles.jump, { backgroundColor: bubble }]}
			>
				<Glyph name="chevronDown" size={22} color={colors.foreground} />
				{missed > 0 ? (
					<View style={[styles.badge, { backgroundColor: colors.brand }]}>
						<Typography
							allowFontScaling={false}
							color="onBrand"
							style={{ fontFamily: FONT.semibold, fontSize: 12, lineHeight: 16 }}
						>
							{missed > 99 ? '99+' : missed}
						</Typography>
					</View>
				) : null}
			</Tappable>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	fade: { position: 'absolute', left: 0, right: 0, height: 10 },
	unread: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingHorizontal: 16,
		paddingTop: 16,
	},
	jump: {
		width: TOUCH,
		height: TOUCH,
		borderRadius: TOUCH / 2,
		alignItems: 'center',
		justifyContent: 'center',
		boxShadow: '0 1px 2px rgba(23,24,26,0.08), 0 4px 16px rgba(23,24,26,0.14)',
	},
	badge: {
		position: 'absolute',
		top: -4,
		right: -4,
		minWidth: 20,
		height: 20,
		borderRadius: 10,
		paddingHorizontal: 5,
		alignItems: 'center',
		justifyContent: 'center',
	},
});
