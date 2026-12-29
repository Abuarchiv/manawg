import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { splitBody } from '@/features/chat/chat-text';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { Typography } from '~/components/ui';
import { locale } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { useNameInk } from '~/lib/people';
import { FONT, useColors, useScheme } from '~/lib/theme';

/** Colours only the chat has; `chat.module.css` in the web app. */
export function useChatColors() {
	const dark = useScheme() === 'dark';
	return dark
		? { ground: '#0d1210', bubble: '#2b2b2d', pill: '#0f0f1099', quote: '#ffffff17' }
		: { ground: '#eef3ee', bubble: '#ffffff', pill: '#ffffffbf', quote: '#0000000d' };
}

const clock = dateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
export const clockTime = (iso: string) => clock.format(new Date(iso));

/** A line on the ground between the messages: the day, or what happened in the flat. */
export function Pill({ children, strong = false }: { children: string; strong?: boolean }) {
	const { pill } = useChatColors();
	return (
		<View style={[styles.pill, { backgroundColor: pill }]}>
			<Typography
				variant="meta"
				color={strong ? 'foreground' : 'mutedForeground'}
				style={[{ textAlign: 'center' }, strong && { fontFamily: FONT.semibold }]}
			>
				{children}
			</Typography>
		</View>
	);
}

function Mention({ name, ownName, children }: { name: string; ownName: string; children: string }) {
	const colors = useColors();
	const ink = useNameInk(name);
	return (
		<Text
			style={[
				{ fontFamily: FONT.semibold },
				name === ownName
					? { color: colors.onBrand, backgroundColor: colors.brand }
					: { color: ink },
			]}
		>
			{children}
		</Text>
	);
}

/** The words of a message: mentions stand out, and a tap on a link opens it. */
export function MessageWords({
	body,
	names,
	ownName,
	onOwn,
}: {
	body: string;
	names: readonly string[];
	ownName: string;
	/** On the green of an own message, where every word is white. */
	onOwn: boolean;
}): ReactNode {
	return splitBody(body, names).map((part, index) => {
		const { href, mention, text } = part;
		// The parts of a body are static, so their place is their key.
		const key = `${index}`;
		if (href) {
			return (
				<Text
					key={key}
					onPress={() => openLink(href)}
					suppressHighlighting
					style={{ textDecorationLine: 'underline' }}
				>
					{text}
				</Text>
			);
		}
		if (!mention) return text;
		if (onOwn) {
			return (
				<Text key={key} style={{ fontFamily: FONT.semibold }}>
					{text}
				</Text>
			);
		}
		return (
			<Mention key={key} name={mention} ownName={ownName}>
				{text}
			</Mention>
		);
	});
}

const styles = StyleSheet.create({
	pill: {
		alignSelf: 'center',
		maxWidth: '100%',
		borderRadius: 999,
		paddingHorizontal: 12,
		paddingVertical: 4,
	},
});
