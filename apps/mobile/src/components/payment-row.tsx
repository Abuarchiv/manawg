import { Alert, View } from 'react-native';
import { formatMoney } from '@/core/utils/money';
import { dayLabel } from '@/features/expenses/components/ledger/ledger-days';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import { MemberAvatar, Row, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FACE, useColors } from '~/lib/theme';
import { useToday } from '~/lib/use-today';
import { useUndoPayment } from '~/lib/use-undo-payment';

/** In the place of a picture: the person who pays, with the one who gets it as a small face on the corner. */
export function FacePair({ from, to }: { from: string; to?: string }) {
	const colors = useColors();
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={{ width: FACE.row, height: FACE.row, flexShrink: 0 }}
		>
			<MemberAvatar name={from} size={FACE.row} />
			{to ? (
				<View style={{ position: 'absolute', right: -4, bottom: -4 }}>
					<MemberAvatar name={to} size={FACE.picture} ring={colors.background} />
				</View>
			) : null}
		</View>
	);
}

/** A recorded payment between two people; the two of them can take it back. */
export function PaymentRow({ payment }: { payment: ExpensePaymentInput }) {
	const t = useT();
	const flat = useFlat();
	const { find } = usePeople();
	const undo = useUndoPayment();
	const today = useToday();
	const { id, fromMemberId, toMemberId } = payment;
	const from = find(fromMemberId)?.name ?? t('common.unknownPerson');
	const to = find(toMemberId)?.name ?? t('common.unknownPerson');
	const amount = formatMoney(payment.amountCents, payment.currency, { locale });
	const line = t('expenses-debts.cash.line', {
		fromSelf: fromMemberId === flat.memberId ? 'yes' : 'no',
		from,
		toSelf: toMemberId === flat.memberId ? 'yes' : 'no',
		to,
	});
	const paidAt = payment.completedAt ? new Date(payment.completedAt) : null;
	const day =
		paidAt && !Number.isNaN(paidAt.getTime()) ? t(dayLabel(paidAt, new Date(today), locale)) : '';
	const own = fromMemberId === flat.memberId || toMemberId === flat.memberId;

	const content = (
		<>
			<FacePair from={from} to={to} />
			<View style={{ flex: 1, minWidth: 0 }}>
				<Typography variant="strong" android_hyphenationFrequency="normal">
					{line}
				</Typography>
				<Typography variant="meta" color="mutedForeground">
					{[day, t('expenses-debts.cash.title')].filter(Boolean).join(', ')}
				</Typography>
			</View>
			<Typography variant="amount">{amount}</Typography>
		</>
	);
	if (!own || !id)
		return (
			<Row>
				<View accessible style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
					{content}
				</View>
			</Row>
		);
	return (
		<Row
			label={[t('expenses-debts.cash.title'), line, amount, day].filter(Boolean).join(', ')}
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
		</Row>
	);
}
