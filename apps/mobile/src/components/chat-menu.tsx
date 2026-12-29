import { type ReactNode, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { initialWindowMetrics } from 'react-native-safe-area-context';
import { QUICK_REACTIONS } from '@/features/chat/chat-pure';
import { reactorNames } from '@/features/chat/chat-reactions';
import type { ReactionSummary } from '@/features/chat/chat-types';
import type { BubblePerson } from '~/components/chat-bubble';
import { Glyph, type GlyphName } from '~/components/glyph';
import { Row, Tappable, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { GUTTER, TOUCH, useColors } from '~/lib/theme';

/** iOS shows no dialog, page or keyboard for the screen below while the sheet is still leaving. */
const AFTER_CLOSE_MS = 320;
/** Of the window, which this covers; inside the tabs the inset counts the tab bar as well. */
const WINDOW_BOTTOM = initialWindowMetrics?.insets.bottom ?? 0;

export type MenuAction = {
	icon: GlyphName;
	label: string;
	destructive?: boolean;
	onPress: () => void;
};

export type ChatMenuContent = {
	title: string;
	text?: string;
	actions: readonly MenuAction[];
	/** Only a chat message has them. */
	reactions?: readonly ReactionSummary[];
	/** Own messages: how far this one got. */
	read?: string | null;
	/** Offers the emojis above the actions. */
	onReact?: (emoji: string) => void;
};

const NO_REACTIONS: readonly ReactionSummary[] = [];

/** What one can do with a message, a post or on a page, in a sheet from below: the emojis, then the actions. */
export function ChatMenu({
	content,
	people,
	viewerId,
	onClose,
}: {
	/** Null while nothing is open. */
	content: ChatMenuContent | null;
	people: readonly BubblePerson[];
	viewerId: string;
	onClose: () => void;
}) {
	const t = useT();
	const colors = useColors();
	const { height } = useWindowDimensions();
	// Stays while the sheet fades away after its message is gone.
	const [last, setLast] = useState(content);
	if (content && content !== last) setLast(content);
	const shown = content ?? last;
	if (!shown) return null;
	const { reactions = NO_REACTIONS, read, onReact } = shown;
	const words = { you: t('chat.bubble.you'), former: t('chat.bubble.formerMember') };
	return (
		<Modal
			visible={content !== null}
			transparent
			statusBarTranslucent
			navigationBarTranslucent
			animationType="fade"
			onRequestClose={onClose}
		>
			<View style={{ flex: 1, justifyContent: 'flex-end' }} accessibilityViewIsModal>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t('shell.ui.close')}
					onPress={onClose}
					style={{ flex: 1, minHeight: 48, backgroundColor: '#00000066' }}
				/>
				{/* Behind the round corners and below the sheet while it slides in. */}
				<View style={{ backgroundColor: '#00000066' }}>
					<Animated.View
						entering={SlideInDown.duration(220)}
						style={{
							borderTopLeftRadius: 28,
							borderTopRightRadius: 28,
							borderCurve: 'continuous',
							backgroundColor: colors.background,
						}}
					>
						<ScrollView
							alwaysBounceVertical={false}
							style={{ flexGrow: 0, maxHeight: height * 0.8 }}
							contentContainerStyle={{
								paddingHorizontal: GUTTER,
								paddingTop: 20,
								paddingBottom: Math.max(WINDOW_BOTTOM, 16) + 4,
								gap: 12,
							}}
						>
							<View style={{ gap: 2 }}>
								<Typography variant="strong" accessibilityRole="header">
									{shown.title}
								</Typography>
								{shown.text ? (
									<Typography variant="meta" color="mutedForeground" numberOfLines={2}>
										{shown.text}
									</Typography>
								) : null}
							</View>
							{onReact ? (
								<View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
									{QUICK_REACTIONS.map((emoji) => {
										const mine = reactions.some(
											(reaction) => reaction.emoji === emoji && reaction.mine,
										);
										return (
											<Tappable
												key={emoji}
												accessibilityRole="button"
												accessibilityState={{ selected: mine }}
												accessibilityLabel={t(
													mine ? 'chat.menu.reactionRemove' : 'chat.menu.reactWith',
													{ emoji },
												)}
												onPress={() => {
													onClose();
													onReact(emoji);
												}}
												style={{
													width: TOUCH,
													height: TOUCH,
													borderRadius: TOUCH / 2,
													alignItems: 'center',
													justifyContent: 'center',
													backgroundColor: mine ? colors.brand : colors.secondary,
												}}
											>
												<Text allowFontScaling={false} style={{ fontSize: 26, lineHeight: 34 }}>
													{emoji}
												</Text>
											</Tappable>
										);
									})}
								</View>
							) : null}
							<View>
								{shown.actions.map((action) => (
									<Action
										key={action.label}
										{...action}
										onPress={() => {
											onClose();
											setTimeout(action.onPress, AFTER_CLOSE_MS);
										}}
									/>
								))}
							</View>
							{reactions.length > 0 || read ? (
								<View style={{ gap: 4 }}>
									{reactions.map(({ emoji, memberIds }) => (
										<Typography key={emoji} variant="meta" color="mutedForeground">
											{`${emoji} ${reactorNames(memberIds, people, viewerId, words)}`}
										</Typography>
									))}
									{read ? (
										<Typography variant="meta" color="mutedForeground">
											{read}
										</Typography>
									) : null}
								</View>
							) : null}
						</ScrollView>
					</Animated.View>
				</View>
			</View>
		</Modal>
	);
}

function Action({ icon, label, destructive = false, onPress }: MenuAction): ReactNode {
	const colors = useColors();
	return (
		<Row onPress={onPress}>
			<Glyph
				name={icon}
				size={22}
				color={destructive ? colors.destructiveText : colors.foreground}
			/>
			<Typography
				variant="strong"
				color={destructive ? 'destructiveText' : 'foreground'}
				style={{ flex: 1 }}
			>
				{label}
			</Typography>
		</Row>
	);
}
