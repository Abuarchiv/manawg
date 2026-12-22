import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TodayImportantInput } from '@/composition/dashboard-today';
import { formatEuroCents } from '@/core/utils/money';
import { Glyph, type GlyphName } from '~/components/glyph';
import { Money } from '~/components/money';
import { Avatar, Tappable, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { ownBalances } from '~/lib/own-balance';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { RADIUS, useColors } from '~/lib/theme';

function Tile({
	glyph,
	label,
	onPress,
	children,
}: {
	glyph: GlyphName;
	label: string;
	onPress: () => void;
	children: ReactNode;
}) {
	const colors = useColors();
	return (
		<Tappable
			accessibilityRole="button"
			onPress={onPress}
			style={[styles.tile, { backgroundColor: colors.card }]}
		>
			<View style={styles.label}>
				<Glyph name={glyph} size={20} color={colors.foreground} />
				<Typography variant="meta" color="mutedForeground" style={{ flex: 1 }} numberOfLines={1}>
					{label}
				</Typography>
			</View>
			{children}
		</Tappable>
	);
}

const MAX_NAMES = 3;

/** The server sends „Tomaten (500 g)“; the tile has room for the names only. */
const withoutQuantity = (name: string) => name.replace(/ \([^()]*\)$/, '');

export function ShoppingTile({ count, names }: { count: number; names: string[] }) {
	const t = useT();
	const router = useRouter();
	const shown = names.slice(0, count > MAX_NAMES ? MAX_NAMES - 1 : MAX_NAMES);
	return (
		<Tile
			glyph="basket"
			label={count === 0 ? t('native.shopping') : t('native.openCount', { count })}
			onPress={() => router.navigate('/shopping')}
		>
			{count === 0 ? (
				<Typography variant="heading">{t('native.toBuyNothing')}</Typography>
			) : (
				<View>
					{shown.map((name) => (
						<Typography key={name} variant="strong" numberOfLines={1}>
							{withoutQuantity(name)}
						</Typography>
					))}
					{count > shown.length ? (
						<Typography variant="meta" color="mutedForeground" style={{ marginTop: 4 }}>
							{t('native.moreCount', { count: count - shown.length })}
						</Typography>
					) : null}
				</View>
			)}
		</Tile>
	);
}

export function BalanceTile({
	balances,
}: {
	balances: NonNullable<TodayImportantInput['balances']>;
}) {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const { colorOf } = usePeople();
	const [first, ...more] = ownBalances(
		balances.map(({ balanceCents, ...entry }) => ({ ...entry, cents: balanceCents })),
		flat.memberId,
	).own;
	const label = first
		? t(first.owed ? 'expenses-debts.summary.owed' : 'expenses-debts.summary.owe')
		: t('shell.nav.expenses');
	return (
		<Tile glyph="wallet" label={label} onPress={() => router.navigate('/expenses')}>
			<Money variant="figure" cents={first?.cents ?? 0} currency={first?.currency} />
			{first ? (
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 }}>
					{first.parts.slice(0, 4).map((part) => (
						<Avatar key={part.id} name={part.name} color={colorOf(part.id)} size={28} />
					))}
					{more.map((balance) => (
						<Typography key={balance.currency} variant="meta" color="mutedForeground">
							{formatEuroCents(balance.owed ? balance.cents : -balance.cents, balance.currency, {
								signed: true,
								locale,
							})}
						</Typography>
					))}
				</View>
			) : (
				<Typography variant="meta" color="mutedForeground">
					{t('native.settledHint')}
				</Typography>
			)}
		</Tile>
	);
}

const styles = StyleSheet.create({
	tile: {
		flex: 1,
		minWidth: 0,
		padding: 16,
		borderRadius: RADIUS.card,
		borderCurve: 'continuous',
		gap: 4,
	},
	label: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
});
