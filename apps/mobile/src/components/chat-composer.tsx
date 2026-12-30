import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import {
	Pressable,
	ScrollView,
	StyleSheet,
	TextInput,
	type TextInputInstance,
	useWindowDimensions,
	View,
} from 'react-native';
import { CHAT_BODY_MAX } from '@/features/chat/chat-pure';
import { detectMention, findMentions } from '@/features/chat/chat-text';
import type { BubblePerson } from '~/components/chat-bubble';
import { useChatColors } from '~/components/chat-parts';
import { Glyph } from '~/components/glyph';
import { TAB_BAR_ROOM } from '~/components/screen';
import { useSnackbar, useSnackbarLift } from '~/components/snackbar';
import { MemberAvatar, Tappable, Typography } from '~/components/ui';
import { errorFeedback, tapFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import { useNameInk } from '~/lib/people';
import { hasBlockedWord } from '~/lib/text-filter';
import { caret, FACE, FIELD, FONT, TOUCH, useColors } from '~/lib/theme';
import { useChatDraft } from '~/lib/use-chat-outbox';
import { useKeyboardUp } from '~/lib/use-keyboard-up';

const STARTERS = ['starterShopping', 'starterCooking', 'starterHome'] as const;
/** So many names fit above the keyboard; the next letter narrows them down. */
const MENTIONS = 4;
const FIELD_MAX = 132;

/** What the field is about besides a new message. */
export type ComposerSubject = {
	kind: 'reply' | 'edit';
	/** Whose message it is, for its colour. */
	name: string;
	title: string;
	preview: string;
};

export type ComposerHandle = {
	focus: () => void;
	/** Puts words back into the field, above what was typed meanwhile. */
	giveBack: (text: string) => void;
	/** Replaces the words and returns the ones that stood there. */
	replace: (text: string) => string;
};

/** The field to write in, above the tab bar, with what it answers and whom one can mention. */
export function ChatComposer({
	ref,
	viewerId,
	others,
	names,
	subject,
	starters,
	onCancel,
	onType,
	onSubmit,
}: {
	ref: Ref<ComposerHandle>;
	viewerId: string;
	/** Whom one can mention. */
	others: readonly BubblePerson[];
	/** Everybody's names, so that "@Anna Lena" never counts as "@Anna". */
	names: readonly string[];
	subject: ComposerSubject | null;
	/** Offers first sentences while the chat is empty. */
	starters: boolean;
	onCancel: () => void;
	onType: () => void;
	onSubmit: (text: string, mentionIds: string[]) => void;
}) {
	const t = useT();
	const colors = useColors();
	const look = useChatColors();
	const show = useSnackbar();
	const keyboardUp = useKeyboardUp();
	const { fontScale } = useWindowDimensions();
	const input = useRef<TextInputInstance>(null);
	const [text, setText] = useState('');
	const [cursor, setCursor] = useState(0);
	const [height, setHeight] = useState(FIELD + 16);
	/** The field while it is empty; the round buttons stand level with its one line. */
	const emptyHeight = Math.max(TOUCH, 22 + 22 * fontScale);
	const level = { marginVertical: (emptyHeight - TOUCH) / 2 };
	useChatDraft(viewerId, text, setText, subject?.kind === 'edit');
	useSnackbarLift(height);

	useImperativeHandle(
		ref,
		() => ({
			focus: () => input.current?.focus(),
			giveBack: (words) => {
				setText((current) => [words, current].filter(Boolean).join('\n'));
				input.current?.focus();
			},
			replace: (words) => {
				setText(words);
				return text;
			},
		}),
		[text],
	);

	const mention = detectMention(text, Math.min(cursor, text.length));
	const query = mention?.query.toLowerCase() ?? '';
	const suggestions = mention
		? others.filter((person) => person.name.toLowerCase().startsWith(query)).slice(0, MENTIONS)
		: [];
	const hasText = text.trim().length > 0;

	function choose(name: string) {
		if (!mention) return;
		const before = text.slice(0, mention.startIndex);
		const after = text.slice(mention.startIndex + 1 + mention.query.length);
		const next = `${before}@${name} ${after}`;
		if (next.length > CHAT_BODY_MAX) return;
		tapFeedback();
		setText(next);
		setCursor(next.length - after.length);
	}

	function submit() {
		const body = text.trim();
		if (!body) return;
		if (hasBlockedWord(body)) {
			errorFeedback();
			return show({ text: t('native.textBlocked') });
		}
		tapFeedback();
		const mentioned = new Set(findMentions(body, names).map((match) => match.name));
		setText('');
		onSubmit(
			body,
			others.filter((person) => mentioned.has(person.name)).map((person) => person.id),
		);
	}

	return (
		<View
			onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height - bottomRoom(keyboardUp))}
			style={{
				gap: 8,
				paddingTop: 8,
				paddingHorizontal: 12,
				paddingBottom: bottomRoom(keyboardUp) + 8,
				backgroundColor: look.ground,
			}}
		>
			{starters && !text ? (
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					keyboardShouldPersistTaps="handled"
					style={{ marginHorizontal: -12 }}
					contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}
				>
					{STARTERS.map((starter) => {
						const words = t(`chat.composer.${starter}`);
						return (
							<Tappable
								key={starter}
								accessibilityRole="button"
								onPress={() => {
									setText(words);
									input.current?.focus();
								}}
								style={[styles.starter, { backgroundColor: look.bubble }]}
							>
								<Typography variant="meta" style={{ fontFamily: FONT.semibold }}>
									{words}
								</Typography>
							</Tappable>
						);
					})}
				</ScrollView>
			) : null}
			{suggestions.length > 0 ? (
				<View style={[styles.box, { backgroundColor: look.bubble, paddingVertical: 4 }]}>
					{suggestions.map(({ id, name }) => (
						<Pressable
							key={id}
							accessibilityRole="button"
							accessibilityLabel={`@${name}`}
							onPress={() => choose(name)}
							style={({ pressed }) => [
								styles.suggestion,
								pressed && { backgroundColor: colors.accent },
							]}
						>
							<MemberAvatar name={name} size={FACE.reply} />
							<Typography variant="strong" numberOfLines={1} style={{ flex: 1 }}>
								{name}
							</Typography>
						</Pressable>
					))}
				</View>
			) : null}
			<View style={[styles.box, { backgroundColor: look.bubble, padding: 2 }]}>
				{subject ? <Subject subject={subject} onCancel={onCancel} /> : null}
				<View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
					{others.length > 0 ? (
						<Tappable
							accessibilityRole="button"
							accessibilityLabel={t('chat.composer.mentionAria')}
							onPress={() => {
								const next = `${text}${text && !/\s$/.test(text) ? ' ' : ''}@`;
								setText(next);
								setCursor(next.length);
								input.current?.focus();
							}}
							style={[styles.round, level]}
						>
							<Glyph name="at" size={22} color={colors.mutedForeground} />
						</Tappable>
					) : null}
					<TextInput
						ref={input}
						accessibilityLabel={t('chat.composer.inputAria')}
						placeholder={t('chat.composer.placeholder')}
						placeholderTextColor={colors.mutedForeground}
						{...caret(colors.foreground)}
						multiline
						value={text}
						onChangeText={(next) => {
							setText(next);
							onType();
						}}
						onSelectionChange={({ nativeEvent }) => setCursor(nativeEvent.selection.end)}
						maxLength={CHAT_BODY_MAX}
						style={[
							styles.input,
							{ color: colors.foreground, paddingLeft: others.length > 0 ? 4 : 16 },
							// iOS keeps the height of the words just sent until something is typed.
							text === '' && { height: emptyHeight },
						]}
					/>
					{hasText ? (
						<Tappable
							accessibilityRole="button"
							accessibilityLabel={t(
								subject?.kind === 'edit' ? 'chat.bubble.save' : 'chat.composer.sendAria',
							)}
							onPress={submit}
							style={[styles.round, level, { backgroundColor: colors.brand }]}
						>
							<Glyph
								name={subject?.kind === 'edit' ? 'check' : 'send'}
								size={22}
								color={colors.onBrand}
							/>
						</Tappable>
					) : null}
				</View>
			</View>
		</View>
	);
}

/** The keyboard takes the place of the tab bar. */
const bottomRoom = (keyboardUp: boolean) => (keyboardUp ? 0 : TAB_BAR_ROOM);

/** What is answered or changed, with the way out of it. */
function Subject({ subject, onCancel }: { subject: ComposerSubject; onCancel: () => void }) {
	const t = useT();
	const colors = useColors();
	const look = useChatColors();
	const ink = useNameInk(subject.name);
	return (
		<View style={[styles.subject, { backgroundColor: look.quote }]}>
			<View style={{ width: 3, alignSelf: 'stretch', marginVertical: 8, backgroundColor: ink }} />
			<View style={{ flex: 1, minWidth: 0, paddingVertical: 8 }}>
				<Typography
					variant="meta"
					numberOfLines={2}
					style={{ color: ink, fontFamily: FONT.semibold }}
				>
					{subject.title}
				</Typography>
				<Typography variant="meta" color="mutedForeground" numberOfLines={1}>
					{subject.preview}
				</Typography>
			</View>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={t(
					subject.kind === 'edit' ? 'chat.bubble.cancel' : 'chat.composer.cancelReply',
				)}
				onPress={onCancel}
				style={styles.round}
			>
				<Glyph name="close" size={18} color={colors.foreground} />
			</Tappable>
		</View>
	);
}

const styles = StyleSheet.create({
	box: {
		borderRadius: FIELD / 2,
		borderCurve: 'continuous',
		overflow: 'hidden',
	},
	starter: {
		minHeight: TOUCH,
		borderRadius: TOUCH / 2,
		paddingHorizontal: 16,
		justifyContent: 'center',
	},
	suggestion: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		minHeight: 48,
		paddingHorizontal: 12,
	},
	subject: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingLeft: 12,
		borderRadius: 22,
		marginBottom: 2,
	},
	round: {
		width: TOUCH,
		height: TOUCH,
		borderRadius: TOUCH / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
	input: {
		flex: 1,
		minHeight: TOUCH,
		maxHeight: FIELD_MAX,
		paddingTop: 11,
		paddingBottom: 11,
		paddingRight: 8,
		fontFamily: FONT.regular,
		fontSize: 16,
		letterSpacing: 0,
		textAlignVertical: 'center',
	},
});
