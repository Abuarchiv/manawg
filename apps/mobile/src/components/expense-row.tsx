import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { formatEuroCents } from '@/core/utils/money';
import type { Expense } from '@/features/expenses/expense-types';
import { DISC_INSET, Disc, Row, RowPressable, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { expenseGlyph } from '~/lib/item-glyph';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';

/** Total and own share next to each other, because the share is what people look for. */
export function ExpenseRow({ expense, first }: { expense: Expense; first: boolean }) {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const { find, colorOf } = usePeople();
	const payer = expense.paidByMemberId;
	const share = expense.splits.find((split) => split.debtorMemberId === flat.memberId);
	const money = (cents: number) => formatEuroCents(cents, expense.currency, { locale });
	const total = money(expense.amountCents);
	const paidBy = t('native.paidBy', {
		who: payer === flat.memberId ? 'self' : 'other',
		name: find(payer)?.name ?? t('common.unknownPerson'),
	});
	const yours = share
		? t('native.yourShare', { amount: money(share.amountCents) })
		: t('native.notYours');
	return (
		<RowPressable
			accessibilityRole="button"
			accessibilityLabel={[expense.description, total, paidBy, yours].join(', ')}
			onPress={() => router.push({ pathname: '/expense/[id]', params: { id: expense.id } })}
		>
			<Row first={first} inset={DISC_INSET}>
				<Disc glyph={expenseGlyph(expense.description, expense.category)} color={colorOf(payer)} />
				<View style={{ flex: 1 }}>
					<View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
						<Typography variant="strong" numberOfLines={2} style={{ flex: 1 }}>
							{expense.description}
						</Typography>
						<Typography variant="amount">{total}</Typography>
					</View>
					{/* On a narrow phone or with large text the share moves below the payer. */}
					<View style={styles.details}>
						<Typography variant="meta" color="mutedForeground">
							{paidBy}
						</Typography>
						<Typography
							variant="meta"
							color="mutedForeground"
							style={{ fontVariant: ['tabular-nums'] }}
						>
							{yours}
						</Typography>
					</View>
				</View>
			</Row>
		</RowPressable>
	);
}

const styles = StyleSheet.create({
	details: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'space-between',
		columnGap: 12,
	},
});
