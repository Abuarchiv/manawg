import { Alert, View } from 'react-native';
import { formatEuroCents } from '@/core/utils/money';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import { DISC_INSET, Disc, Row, RowPressable, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { useUndoPayment } from '~/lib/use-undo-payment';

/** A recorded payment between two people; the two of them can take it back. */
export function PaymentRow({ payment, first }: { payment: ExpensePaymentInput; first: boolean }) {
	const t = useT();
	const flat = useFlat();
	const { find, colorOf } = usePeople();
	const undo = useUndoPayment();
	const { id, fromMemberId, toMemberId } = payment;
	const from = find(fromMemberId)?.name ?? t('common.unknownPerson');
	const to = find(toMemberId)?.name ?? t('common.unknownPerson');
	const amount = formatEuroCents(payment.amountCents, payment.currency, { locale });
	const line = t('expenses-debts.cash.line', {
		fromSelf: fromMemberId === flat.memberId ? 'yes' : 'no',
		from,
		toSelf: toMemberId === flat.memberId ? 'yes' : 'no',
		to,
	});
	const own = fromMemberId === flat.memberId || toMemberId === flat.memberId;

	const content = (
		<Row first={first} inset={DISC_INSET}>
			<Disc glyph="wallet" color={colorOf(fromMemberId)} />
			<View style={{ flex: 1 }}>
				<Typography variant="strong">{line}</Typography>
				<Typography variant="meta" color="mutedForeground">
					{t('native.payment')}
				</Typography>
			</View>
			<Typography variant="amount">{amount}</Typography>
		</Row>
	);
	if (!own || !id) return <View accessible>{content}</View>;
	return (
		<RowPressable
			accessibilityRole="button"
			accessibilityLabel={[t('native.payment'), line, amount].join(', ')}
			onPress={() =>
				Alert.alert(
					t('expenses-debts.cash.voidTitle'),
					t('expenses-debts.cash.voidBody', { amount, from, to }),
					[
						{ text: t('expenses.row.cancel'), style: 'cancel' },
						{
							text: t('expenses-debts.cash.void'),
							style: 'destructive',
							onPress: () => void undo(id),
						},
					],
				)
			}
		>
			{content}
		</RowPressable>
	);
}
