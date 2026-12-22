import { View } from 'react-native';
import { formatEuroCents } from '@/core/utils/money';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import { Glyph } from '~/components/glyph';
import { Avatar, Card, DISC, DISC_INSET, Row, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import type { ownBalances } from '~/lib/own-balance';
import { usePeople } from '~/lib/people';
import { useColors } from '~/lib/theme';

/** The one figure this tab is about, and who it is made of. */
export function OwnBalance({ own }: { own: ReturnType<typeof ownBalances>['own'] }) {
	const t = useT();
	const { colorOf } = usePeople();
	if (own.length === 0) {
		return (
			<View style={{ gap: 4 }}>
				<Typography variant="title">{t('expenses-debts.summary.settled')}</Typography>
				<Typography color="mutedForeground">{t('native.settledHint')}</Typography>
			</View>
		);
	}
	return own.map((balance) => (
		<View key={balance.currency} style={{ gap: 16 }}>
			<View>
				<Typography color="mutedForeground">
					{t(balance.owed ? 'expenses-debts.summary.owed' : 'expenses-debts.summary.owe')}
				</Typography>
				<Typography
					variant="display"
					numberOfLines={1}
					adjustsFontSizeToFit
					maxFontSizeMultiplier={1.3}
				>
					{formatEuroCents(balance.cents, balance.currency, { locale })}
				</Typography>
			</View>
			{balance.parts.length > 1 ? (
				<View
					accessibilityElementsHidden
					importantForAccessibility="no-hide-descendants"
					style={{ flexDirection: 'row', gap: 3, height: 14 }}
				>
					{balance.parts.map((part) => (
						<View
							key={part.id}
							style={{
								flex: part.cents,
								minWidth: 8,
								borderRadius: 4,
								backgroundColor: colorOf(part.id),
							}}
						/>
					))}
				</View>
			) : null}
			<Card>
				{balance.parts.map((part, index) => (
					<Row key={part.id} first={index === 0} inset={DISC_INSET}>
						<Avatar name={part.name} color={colorOf(part.id)} size={DISC} />
						<Typography variant="strong" style={{ flex: 1 }}>
							{t('home.today.debtTitle', {
								direction: balance.owed ? 'incoming' : 'outgoing',
								name: part.name,
							})}
						</Typography>
						<Typography variant="amount">
							{formatEuroCents(part.cents, balance.currency, { locale })}
						</Typography>
					</Row>
				))}
			</Card>
		</View>
	));
}

/** A payment between two flatmates. */
export function SettleRow({ debt, first }: { debt: SimplifiedDebt; first: boolean }) {
	const t = useT();
	const colors = useColors();
	const { colorOf } = usePeople();
	return (
		<Row first={first}>
			<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
				<Avatar name={debt.fromName} color={colorOf(debt.fromId)} size={32} />
				<Glyph name="arrowRight" size={14} color={colors.mutedForeground} />
				<Avatar name={debt.toName} color={colorOf(debt.toId)} size={32} />
			</View>
			<Typography style={{ flex: 1 }}>
				{t('expenses-debts.debtLine', {
					debtorSelf: 'no',
					debtor: debt.fromName,
					creditorSelf: 'no',
					creditor: debt.toName,
				})}
			</Typography>
			<Typography variant="amount">
				{formatEuroCents(debt.cents, debt.currency, { locale })}
			</Typography>
		</Row>
	);
}
