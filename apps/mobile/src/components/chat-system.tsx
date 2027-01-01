import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import { systemAmountText } from '@/features/chat/chat-system';
import type { BubbleMessage } from '@/features/chat/chat-types';
import { choreThing, expenseThing, type Thing as ThingName } from '@/shared/things';
import { clockTime, useChatColors } from '~/components/chat-parts';
import { Thing, ThingTile } from '~/components/thing';
import { MemberAvatar, Tappable, Typography } from '~/components/ui';
import { useShownText } from '~/lib/hidden-members';
import { locale, useRichT, useT } from '~/lib/i18n';
import { FACE, FONT } from '~/lib/theme';

const asString = (value: unknown, fallback: string) =>
	typeof value === 'string' && value.trim() ? value.trim() : fallback;

/** What happened in the flat, between the messages: an expense or a chore as a small poster. */
export function ChatSystemMessage({
	message,
	viewerId,
	compact,
}: {
	message: BubbleMessage;
	viewerId: string;
	/** One line instead of a poster, for all but the first few in a row. */
	compact: boolean;
}) {
	const t = useT();
	const rich = useRichT();
	const router = useRouter();
	const shown = useShownText();
	const data = message.systemPayload ?? {};
	const actor = asString(data.actorName, t('chat.system.someone'));
	const actorId = asString(data.actorMemberId, '');
	const isOwn = actorId === viewerId;
	const name = <Text style={{ fontFamily: FONT.semibold }}>{actor}</Text>;

	switch (message.systemKind) {
		case 'member.joined':
		case 'member.left': {
			const member = asString(data.name, t('chat.system.someone'));
			const joined = message.systemKind === 'member.joined';
			return (
				<Line picture={<MemberAvatar name={member} size={FACE.picture} />}>
					{t(joined ? 'chat.system.joined' : 'chat.system.left', { name: member, count: 1 })}
				</Line>
			);
		}
		case 'expense.created': {
			const own = asString(data.description, '');
			const title = own && shown(actorId, own);
			const amount = systemAmountText(data, locale);
			// Older messages carry no id and lead nowhere.
			const id = asString(data.expenseId, '');
			const onPress = id ? () => router.navigate(`/expense/${id}`) : undefined;
			const thing = expenseThing(title, locale);
			if (compact || !title || !amount) {
				const description = title || t('chat.system.anExpense');
				return (
					<Line picture={<ThingTile thing={thing} size={28} />} onPress={onPress}>
						{amount
							? t('chat.system.expenseCreated', { actor, description, amount })
							: t('chat.system.expenseCreatedNoAmount', { actor, description })}
					</Line>
				);
			}
			return (
				<Poster
					actor={actor}
					by={
						isOwn ? t('chat.system.expenseByYou') : rich('chat.system.expenseBy', { actor: name })
					}
					thing={thing}
					at={message.createdAt}
					onPress={onPress}
					label={t('chat.system.expenseCreated', { actor, description: title, amount })}
				>
					<Typography numberOfLines={2}>{title}</Typography>
					<Typography variant="card" numberOfLines={1} adjustsFontSizeToFit>
						{amount}
					</Typography>
				</Poster>
			);
		}
		case 'chore.completed': {
			const own = asString(data.title, '');
			const title = own && shown(actorId, own);
			const thing = choreThing(title, locale);
			const words = title
				? t('chat.system.choreCompleted', { actor, title })
				: t('chat.system.choreCompletedNoTitle', { actor });
			if (compact || !title) {
				return <Line picture={<ThingTile thing={thing} size={28} />}>{words}</Line>;
			}
			return (
				<Poster
					actor={actor}
					by={isOwn ? t('chat.system.choreByYou') : rich('chat.system.choreBy', { actor: name })}
					thing={thing}
					at={message.createdAt}
					label={words}
				>
					<Typography variant="heading" numberOfLines={3}>
						{title}
					</Typography>
				</Poster>
			);
		}
		default:
			return <Line>{t('chat.system.unknown')}</Line>;
	}
}

/** A button where it leads somewhere; elsewhere plain words, which nothing announces as disabled. */
function Surface({
	onPress,
	style,
	children,
	...rest
}: {
	onPress: (() => void) | undefined;
	style: ViewStyle;
	children: ReactNode;
	accessibilityLabel?: string;
	hitSlop?: number;
	scale?: number;
}) {
	if (onPress) {
		return (
			<Tappable accessibilityRole="button" onPress={onPress} style={style} {...rest}>
				{children}
			</Tappable>
		);
	}
	return (
		<View accessible accessibilityLabel={rest.accessibilityLabel} style={style}>
			{children}
		</View>
	);
}

/** One line in the middle of the history. */
function Line({
	picture,
	onPress,
	children,
}: {
	picture?: ReactNode;
	onPress?: (() => void) | undefined;
	children: string;
}) {
	const { pill } = useChatColors();
	return (
		<Surface
			hitSlop={6}
			onPress={onPress}
			style={{
				alignSelf: 'center',
				maxWidth: '90%',
				minHeight: 32,
				flexDirection: 'row',
				alignItems: 'center',
				gap: 8,
				borderRadius: 18,
				paddingVertical: 4,
				paddingLeft: 8,
				paddingRight: 12,
				backgroundColor: pill,
			}}
		>
			{picture}
			<Typography variant="meta" style={{ flexShrink: 1 }}>
				{children}
			</Typography>
		</Surface>
	);
}

/** Who did it, what it is, and its photo at the right. */
function Poster({
	actor,
	by,
	thing,
	at,
	label,
	onPress,
	children,
}: {
	actor: string;
	by: ReactNode;
	thing: ThingName;
	at: string;
	label: string;
	onPress?: (() => void) | undefined;
	children: ReactNode;
}) {
	const { bubble } = useChatColors();
	const time = clockTime(at);
	return (
		<Surface
			accessibilityLabel={`${label} ${time}`}
			onPress={onPress}
			scale={0.98}
			style={{
				alignSelf: 'center',
				width: '86%',
				maxWidth: 304,
				minHeight: 104,
				flexDirection: 'row',
				alignItems: 'center',
				borderRadius: 24,
				borderCurve: 'continuous',
				padding: 16,
				backgroundColor: bubble,
			}}
		>
			<View style={{ flex: 3, minWidth: 0, gap: 4 }}>
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
					<MemberAvatar name={actor} size={FACE.reply} />
					<Typography variant="meta" style={{ flexShrink: 1 }}>
						{by}
					</Typography>
				</View>
				{children}
				<Typography variant="meta" color="mutedForeground">
					{time}
				</Typography>
			</View>
			<View style={{ flex: 2, alignItems: 'center' }}>
				<Thing thing={thing} box={104} shadow />
			</View>
		</Surface>
	);
}
