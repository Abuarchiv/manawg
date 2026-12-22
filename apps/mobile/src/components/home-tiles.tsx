import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TodayImportantInput } from '@/composition/dashboard-today';
import { formatEuroCents } from '@/core/utils/money';
import { Glyph, type GlyphName } from '~/components/glyph';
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

/** The server sends „Tomaten (500 g)“; the tile has room for the names only. */
const withoutQuantity = (name: string) => name.replace(/ \([^()]*\)$/, '');

export function ShoppingTile({ count, names }: { count: number; names: string[] }) {
	const t = useT();
	const router = useRouter();
	return (
		<Tile
			glyph="basket"
			label={t('native.shoppingList')}
			onPress={() => router.navigate('/shopping')}
		>
			<Typography variant="figure">{count}</Typography>
			<Typography variant="meta" color="mutedForeground" numberOfLines={1}>
				{count === 0 ? t('native.toBuyNothing') : names.map(withoutQuantity).join(', ')}
			</Typography>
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
			<Typography variant="figure" numberOfLines={1} adjustsFontSizeToFit>
				{formatEuroCents(first?.cents ?? 0, first?.currency, { locale })}
			</Typography>
			{first ? (
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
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
	label: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
});
