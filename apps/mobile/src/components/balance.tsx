import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { formatEuroCents } from '@/core/utils/money';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import { Glyph } from '~/components/glyph';
import { Money } from '~/components/money';
import { Moving } from '~/components/motion';
import { Avatar, Card, DISC, DISC_INSET, Row, RowPressable, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import type { ownBalances } from '~/lib/own-balance';
import { usePeople } from '~/lib/people';
import { useColors } from '~/lib/theme';

type Balance = ReturnType<typeof ownBalances>['own'][number];

/** The one figure this tab is about, and who it is made of. */
export function OwnBalance({ own }: { own: Balance[] }) {
	const t = useT();
	if (own.length === 0) {
		return (
			<View style={{ gap: 4 }}>
				<Typography variant="title">{t('native.expenseSettledTitle')}</Typography>
				<Typography color="mutedForeground">{t('native.expenseSettledHint')}</Typography>
			</View>
		);
	}
	return own.map((balance) => (
		<View key={balance.currency} style={{ gap: 12 }}>
			<View>
				<Typography color="mutedForeground">
					{t(balance.owed ? 'expenses-debts.summary.owed' : 'expenses-debts.summary.owe')}
				</Typography>
				<Money variant="display" cents={balance.cents} currency={balance.currency} />
			</View>
			<Card>
				{balance.parts.length > 1 ? <Proportions parts={balance.parts} /> : null}
				{balance.parts.map((part, index) => (
					<Moving key={part.id}>
						<DebtRow balance={balance} part={part} first={index === 0} />
					</Moving>
				))}
			</Card>
		</View>
	));
}

/** The top edge of the card, split by how much of the sum each person stands for. */
function Proportions({ parts }: { parts: Balance['parts'] }) {
	const { colorOf } = usePeople();
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={{ flexDirection: 'row', gap: 2, height: 8 }}
		>
			{parts.map((part) => (
				<View
					key={part.id}
					style={{ flex: part.cents, minWidth: 8, backgroundColor: colorOf(part.id) }}
				/>
			))}
		</View>
	);
}

/** What one flatmate owes or gets; a tap leads to settling it. */
function DebtRow({
	balance,
	part,
	first,
}: {
	balance: Balance;
	part: Balance['parts'][number];
	first: boolean;
}) {
	const t = useT();
	const colors = useColors();
	const router = useRouter();
	const { colorOf } = usePeople();
	const title = t('home.today.debtTitle', {
		direction: balance.owed ? 'incoming' : 'outgoing',
		name: part.name,
	});
	const amount = formatEuroCents(part.cents, balance.currency, { locale });
	return (
		<RowPressable
			accessibilityRole="button"
			accessibilityLabel={`${title}, ${amount}`}
			accessibilityHint={t('expenses-debts.settle.button')}
			onPress={() =>
				router.push({
					pathname: '/settle/[memberId]',
					params: { memberId: part.id, currency: balance.currency },
				})
			}
		>
			<Row first={first} inset={DISC_INSET}>
				<Avatar name={part.name} color={colorOf(part.id)} size={DISC} />
				<Typography variant="strong" style={{ flex: 1 }}>
					{title}
				</Typography>
				<Typography variant="amount">{amount}</Typography>
				<Glyph name="caretRight" size={16} color={colors.mutedForeground} />
			</Row>
		</RowPressable>
	);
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
