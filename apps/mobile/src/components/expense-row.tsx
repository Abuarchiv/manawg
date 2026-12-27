import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { formatEuroCents } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { dayLabel } from '@/features/expenses/components/ledger/ledger-days';
import { getExpenseImpact } from '@/features/expenses/expense-impact';
import type { Expense } from '@/features/expenses/expense-types';
import { Glyph } from '~/components/glyph';
import { PersonThing } from '~/components/person-thing';
import { Row, Typography } from '~/components/ui';
import { useShownText } from '~/lib/hidden-members';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';

/** Narrower than this (times the text scale) the words give the share a line of its own. */
const SHARE_BESIDE = 250;

/** The picture of what was bought, the amount, and what of it is the own share. */
export function ExpenseRow({ expense }: { expense: Expense }) {
	const t = useT();
	const flat = useFlat();
	const colors = useColors();
	const router = useRouter();
	const { find } = usePeople();
	const { fontScale } = useWindowDimensions();
	const [width, setWidth] = useState(Number.POSITIVE_INFINITY);
	const payer = expense.paidByMemberId;
	const isPayer = payer === flat.memberId;
	const payerName = find(payer)?.name ?? t('common.unknownPerson');
	const description = useShownText()(expense.authorMemberId ?? payer, expense.description);
	const money = (cents: number) => formatEuroCents(cents, expense.currency, { locale });
	const total = money(expense.amountCents);
	const paidOn = new Date(expense.occurredAt);
	const paidBy = t('expenses.row.paidOn', {
		day: Number.isNaN(paidOn.getTime())
			? t('expenses.history.unknownDate')
			: t(dayLabel(paidOn, new Date(), locale, true)),
		self: isPayer ? 'yes' : 'no',
		name: payerName,
	});
	const impact = getExpenseImpact(expense, flat.memberId);
	const mine = expense.splits.find((split) => split.debtorMemberId === flat.memberId);
	const note =
		impact.kind === 'settled'
			? t('expenses.row.statusPaid')
			: impact.kind === 'own'
				? t('expenses.row.onlyYou')
				: mine && mine.amountCents > 0
					? t('expenses.row.yourShare', { amount: money(mine.amountCents) })
					: isPayer
						? t('expenses.row.paidForOthers')
						: t('expenses.row.notInvolved');
	return (
		<Row
			label={[description, total, paidBy, note].join(', ')}
			onPress={() => router.push({ pathname: '/expense/[id]', params: { id: expense.id } })}
		>
			<PersonThing
				things={[expensePicture(description, expense.category, locale)]}
				name={payerName}
			/>
			<View
				onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
				style={{ flex: 1, minWidth: 0 }}
			>
				<View style={styles.title}>
					<Typography variant="strong" numberOfLines={2} style={{ flex: 1, minWidth: 0 }}>
						{description}
					</Typography>
					<Typography variant="amount" style={{ flexShrink: 0 }}>
						{total}
					</Typography>
				</View>
				{/* On a narrow phone or with large text the share is always the third line. */}
				<View style={[styles.details, width < SHARE_BESIDE * fontScale && styles.stacked]}>
					<Typography variant="meta" color="mutedForeground">
						{paidBy}
					</Typography>
					<View style={styles.note}>
						{impact.kind === 'settled' ? (
							<Glyph name="check" size={14} color={colors.settled} strokeWidth={3} />
						) : null}
						<Typography variant="meta" color="mutedForeground">
							{note}
						</Typography>
					</View>
				</View>
			</View>
		</Row>
	);
}

const styles = StyleSheet.create({
	title: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
	details: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'space-between',
		columnGap: 12,
	},
	stacked: { flexDirection: 'column' },
	note: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
