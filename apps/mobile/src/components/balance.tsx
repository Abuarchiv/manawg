import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { formatMoney } from '@/core/utils/money';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import { listFormat } from '@/shared/i18n/intl';
import { PersonPanel, QuietCard } from '~/components/lead';
import { Money } from '~/components/money';
import { Moving } from '~/components/motion';
import { FacePair } from '~/components/payment-row';
import { Button, MemberAvatar, Row, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import type { ownBalances } from '~/lib/own-balance';
import { useExpenses } from '~/lib/queries';
import { FACE, FONT, useColors } from '~/lib/theme';
import { useOwnBalances } from '~/lib/use-own-balances';
import type { OwnDebt } from '~/lib/use-settle';

type Balance = ReturnType<typeof ownBalances>['own'][number];

function useSettleDebt() {
	const router = useRouter();
	return (debt: OwnDebt) =>
		router.navigate({
			pathname: '/settle/[memberId]',
			params: { memberId: debt.memberId, currency: debt.currency },
		});
}

/** The payments that would settle what is open, one per person and currency. */
const openDebts = (own: Balance[]) =>
	own.flatMap((balance) =>
		balance.parts.map(
			(part): OwnDebt => ({
				memberId: part.id,
				name: part.name,
				cents: part.cents,
				currency: balance.currency,
				owed: balance.owed,
			}),
		),
	);

/**
 * What is open between the signed-in person and the others: one large sum on the colour of the
 * other person with the button to settle it, or several payments as rows below a grey sum.
 */
export function MoneyStage({ own }: { own: Balance[] }) {
	const t = useT();
	const settle = useSettleDebt();
	const debts = openDebts(own);
	const [headline] = [...own].sort((a, b) => b.cents - a.cents);
	if (!headline) {
		return (
			<QuietCard
				thing="piggy"
				title={t('expenses-debts.stage.settled')}
				detail={t('expenses-debts.stage.settledDetail')}
			/>
		);
	}
	const only = debts.length === 1 ? debts[0] : undefined;
	const names = headline.parts.map((part) => part.name);
	const sum = formatMoney(headline.cents, headline.currency, { locale });
	const line =
		names.length > 1 && headline.parts.length === debts.length
			? t(
					headline.owed
						? 'expenses-debts.stage.owedToYouTotal'
						: 'expenses-debts.stage.youOweTotal',
				)
			: t(headline.owed ? 'expenses-debts.stage.owesYou' : 'expenses-debts.stage.youOwe', {
					names: listFormat(locale).format(names),
					count: names.length,
				});
	return (
		<View style={{ gap: 20 }}>
			<PersonPanel name={only?.name ?? null} figure style={{ gap: 16 }}>
				<View
					accessible
					accessibilityRole="header"
					accessibilityLabel={`${line}, ${sum}`}
					style={{ gap: 6 }}
				>
					<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
						<View style={{ flexDirection: 'row' }}>
							{names.slice(0, 3).map((name, index) => (
								<View key={name} style={index ? { marginLeft: -6 } : null}>
									<MemberAvatar name={name} size={FACE.reply} />
								</View>
							))}
						</View>
						<Typography style={{ flexShrink: 1 }}>{line}</Typography>
					</View>
					<Money variant="display" cents={headline.cents} currency={headline.currency} />
				</View>
				{only ? (
					<Button
						label={t('expenses-debts.settle.button')}
						size="large"
						onPress={() => settle(only)}
						style={{ alignSelf: 'flex-start', minWidth: 160 }}
					/>
				) : null}
			</PersonPanel>
			{debts.length > 1 ? (
				<View>
					{debts.map((debt) => (
						<Moving key={`${debt.currency}:${debt.memberId}`}>
							<OpenPayment debt={debt} onSettle={() => settle(debt)} />
						</Moving>
					))}
				</View>
			) : null}
		</View>
	);
}

/** What is open between the signed-in person and one flatmate, or that they are even. */
export function OpenWith({ memberId }: { memberId: string }) {
	const t = useT();
	const settle = useSettleDebt();
	const { own } = useOwnBalances();
	// Without the expenses everybody would look even.
	const loaded = useExpenses().data !== undefined;
	if (!loaded) return null;
	const debts = openDebts(own).filter((debt) => debt.memberId === memberId);
	if (debts.length === 0)
		return <Typography variant="strong">{t('settings.members.even')}</Typography>;
	return (
		<View>
			{debts.map((debt) => (
				<OpenPayment key={debt.currency} debt={debt} onSettle={() => settle(debt)} />
			))}
		</View>
	);
}

/** One person the signed-in person owes or is owed by; a tap leads to settling it. */
function OpenPayment({ debt, onSettle }: { debt: OwnDebt; onSettle: () => void }) {
	const t = useT();
	const colors = useColors();
	const title = t(debt.owed ? 'expenses-debts.open.from' : 'expenses-debts.open.to', {
		name: debt.name,
	});
	const amount = formatMoney(debt.cents, debt.currency, { locale });
	return (
		<Row label={`${title}, ${amount}`} hint={t('expenses-debts.settle.button')} onPress={onSettle}>
			<MemberAvatar name={debt.name} size={FACE.row} />
			<View style={{ flex: 1, minWidth: 0 }}>
				<Typography variant="meta" color="mutedForeground" android_hyphenationFrequency="normal">
					{title}
				</Typography>
				<Typography variant="amount">{amount}</Typography>
			</View>
			<View
				style={{
					minHeight: 40,
					borderRadius: 999,
					paddingHorizontal: 16,
					justifyContent: 'center',
					backgroundColor: colors.secondary,
				}}
			>
				{/* The words beside it need the room, and the whole row is the button. */}
				<Typography
					variant="meta"
					maxFontSizeMultiplier={1.2}
					style={{ fontFamily: FONT.semibold }}
				>
					{t('expenses-debts.settle.button')}
				</Typography>
			</View>
		</Row>
	);
}

/** A payment between two other flatmates. */
export function SettleRow({ debt }: { debt: SimplifiedDebt }) {
	const t = useT();
	return (
		<Row>
			<FacePair from={debt.fromName} to={debt.toName} />
			<Typography variant="strong" android_hyphenationFrequency="normal" style={{ flex: 1 }}>
				{t('expenses-debts.debtLine', {
					debtorSelf: 'no',
					debtor: debt.fromName,
					creditorSelf: 'no',
					creditor: debt.toName,
				})}
			</Typography>
			<Typography variant="amount">{formatMoney(debt.cents, debt.currency, { locale })}</Typography>
		</Row>
	);
}
