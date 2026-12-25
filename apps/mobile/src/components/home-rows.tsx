import * as WebBrowser from 'expo-web-browser';
import { View } from 'react-native';
import type { FeedActivityItem } from '@/composition/activity-types';
import type { TodayImportantItem } from '@/composition/dashboard-today';
import { formatEuroCents } from '@/core/utils/money';
import { relativeTimeMessage } from '@/core/utils/time';
import { Glyph, type GlyphName } from '~/components/glyph';
import { Avatar, DISC_INSET, Disc, Row, RowPressable, Typography } from '~/components/ui';
import { API_URL } from '~/lib/config';
import { shortDay } from '~/lib/day-label';
import { locale, type NativeKey, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FONT, useColors } from '~/lib/theme';

const GLYPHS: Partial<Record<TodayImportantItem['kind'], GlyphName>> = {
	announcement: 'pushPin',
	absence: 'airplaneTilt',
	recurring: 'repeat',
};

/** An announcement, an absence or a bill that is due. Only what has a tab here can be opened. */
export function NoticeRow({
	item,
	memberId,
	until,
	first = false,
}: {
	item: TodayImportantItem;
	/** Whom it is about, for the colour. */
	memberId?: string | undefined;
	/** Last day of an absence. */
	until?: string | undefined;
	first?: boolean;
}) {
	const t = useT();
	const colors = useColors();
	const { colorOf } = usePeople();
	const content = (
		<Row first={first} inset={DISC_INSET}>
			<Disc glyph={GLYPHS[item.kind] ?? 'pushPin'} color={colorOf(memberId)} />
			<View style={{ flex: 1 }}>
				<Typography variant="strong">
					{typeof item.title === 'string' ? item.title : t(item.title)}
				</Typography>
				<Typography
					variant="meta"
					color={item.tone === 'danger' ? 'destructiveText' : 'mutedForeground'}
				>
					{until
						? t('native.until', { date: shortDay(until) })
						: typeof item.detail === 'string'
							? item.detail
							: t(item.detail)}
				</Typography>
			</View>
			{item.kind === 'recurring' ? (
				<Glyph name="arrowSquareOut" size={20} color={colors.mutedForeground} />
			) : null}
		</Row>
	);
	if (item.kind !== 'recurring') return content;
	return (
		<RowPressable
			accessibilityRole="button"
			onPress={() => void WebBrowser.openBrowserAsync(API_URL + item.href)}
		>
			{content}
		</RowPressable>
	);
}

/** The server names only the thing; who did what with it is said here. */
const DEEDS: Partial<Record<FeedActivityItem['kind'], NativeKey>> = {
	expense: 'native.newsPaid',
	shopping: 'native.newsBought',
	chore: 'native.newsDone',
};

/** News is there to read, not to tap, so it sits on the canvas without a card. */
export function ActivityRow({ entry }: { entry: FeedActivityItem }) {
	const t = useT();
	const flat = useFlat();
	const { colorOf } = usePeople();
	const own = entry.memberId === flat.memberId;
	const who = own ? t('activity.feed.you') : entry.memberName;
	const deed = entry.sentence ? undefined : DEEDS[entry.kind];
	const when = t(relativeTimeMessage(entry.timestamp, Date.now(), locale));
	return (
		<View style={{ flexDirection: 'row', gap: 12 }}>
			<Avatar name={entry.memberName} color={colorOf(entry.memberId)} size={32} />
			<View style={{ flex: 1 }}>
				<Typography variant="meta" style={{ fontSize: 15, lineHeight: 20 }}>
					{entry.sentence || deed ? (
						<Typography variant="meta" style={{ fontSize: 15, fontFamily: FONT.semibold }}>
							{`${who} `}
						</Typography>
					) : null}
					{deed
						? t(deed, { who: own ? 'self' : 'other', title: entry.text })
						: own
							? (entry.selfText ?? entry.text)
							: entry.text}
				</Typography>
				<Typography variant="meta" color="mutedForeground">
					{entry.sentence || deed ? when : `${who} · ${when}`}
				</Typography>
			</View>
			{entry.amountCents === undefined ? null : (
				<Typography variant="amount" style={{ fontSize: 15 }}>
					{formatEuroCents(entry.amountCents, entry.currency ?? 'EUR', { locale })}
				</Typography>
			)}
		</View>
	);
}
