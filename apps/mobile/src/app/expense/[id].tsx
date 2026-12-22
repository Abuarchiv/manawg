import { useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Alert, View } from 'react-native';
import { toBerlinDayKey } from '@/core/utils/berlin-day';
import { formatEuroCents } from '@/core/utils/money';
import type { Expense } from '@/features/expenses/expense-types';
import { Labelled } from '~/components/expense-form';
import { ExpenseSheet, SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { Money } from '~/components/money';
import { useSnackbar } from '~/components/snackbar';
import {
	Avatar,
	Button,
	Card,
	DISC,
	DISC_INSET,
	Disc,
	ErrorText,
	Row,
	Typography,
} from '~/components/ui';
import { dayLabel } from '~/lib/day-label';
import { locale, useT } from '~/lib/i18n';
import { expenseGlyph } from '~/lib/item-glyph';
import { usePeople } from '~/lib/people';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { deleteBarrier, useDeleteExpense } from '~/lib/use-delete-expense';

export default function ExpenseDetail() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const expenses = useExpenses();
	const members = useMembers();
	const found = expenses.data?.expenses.find((item) => item.id === id);
	// Stays on the sheet while it slides away after the expense has left the list.
	const [shown, setShown] = useState(found);
	if (found && found !== shown) setShown(found);
	const expense = found ?? shown;
	return (
		<ExpenseSheet>
			{expense && members.data ? (
				<Details expense={expense} />
			) : (
				<SheetFallback queries={[expenses, members]} gone="native.expenseGone" />
			)}
		</ExpenseSheet>
	);
}

function Details({ expense }: { expense: Expense }) {
	const t = useT();
	const flat = useFlat();
	const close = useCloseSheet();
	const show = useSnackbar();
	const { find, colorOf } = usePeople();
	const { remove, busy, error } = useDeleteExpense({
		onDeleted: () => {
			close();
			show({ text: t('expenses.notices.deleted') });
		},
	});
	const payer = expense.paidByMemberId;
	const barrier = deleteBarrier(expense, flat.memberId);
	const money = (cents: number) => formatEuroCents(cents, expense.currency, { locale });
	const nameOf = (id: string) =>
		id === flat.memberId ? t('expenses.row.you') : (find(id)?.name ?? t('common.unknownPerson'));
	// Avatars show the initials of the name, also where the text says „Du“.
	const avatarOf = (id: string, size: number) => (
		<Avatar name={find(id)?.name ?? '?'} color={colorOf(id)} size={size} />
	);

	function confirmDelete() {
		Alert.alert(
			t('expenses.row.deleteTitle'),
			t('expenses.row.deleteBody', {
				description: expense.description,
				amount: money(expense.amountCents),
			}),
			[
				{ text: t('expenses.row.cancel'), style: 'cancel' },
				{
					text: t('expenses.row.delete'),
					style: 'destructive',
					onPress: () => void remove(expense),
				},
			],
		);
	}

	return (
		<>
			<View style={{ gap: 8 }}>
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
					<Disc
						glyph={expenseGlyph(expense.description, expense.category)}
						color={colorOf(payer)}
					/>
					<Typography variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
						{expense.description}
					</Typography>
				</View>
				<Money variant="display" cents={expense.amountCents} currency={expense.currency} />
			</View>
			<Card>
				<Fact first label={t('expenses-form.fields.paidBy')}>
					{avatarOf(payer, 24)}
					<Typography variant="strong" style={{ flexShrink: 1 }}>
						{nameOf(payer)}
					</Typography>
				</Fact>
				<Fact label={t('expenses-form.fields.date')}>
					<Typography variant="strong" style={{ flexShrink: 1, textAlign: 'right' }}>
						{dayLabel(toBerlinDayKey(expense.occurredAt) ?? '', t)}
					</Typography>
				</Fact>
				<Fact label={t('expenses-form.fields.category')}>
					<Typography variant="strong" style={{ flexShrink: 1, textAlign: 'right' }}>
						{t(`expenses.categories.${expense.category}`)}
					</Typography>
				</Fact>
			</Card>
			<Labelled label={t('native.sharedWith')}>
				<Card>
					{expense.splits.map((split, index) => (
						<View key={split.id} accessible>
							<Row first={index === 0} inset={DISC_INSET}>
								{avatarOf(split.debtorMemberId, DISC)}
								<View style={{ flex: 1 }}>
									<Typography variant="strong">{nameOf(split.debtorMemberId)}</Typography>
									{split.settledAt !== null && split.debtorMemberId !== payer ? (
										<Typography variant="meta" color="mutedForeground">
											{t('native.expenseSharePaid')}
										</Typography>
									) : null}
								</View>
								<Typography variant="amount">{money(split.amountCents)}</Typography>
							</Row>
						</View>
					))}
				</Card>
			</Labelled>
			{barrier ? (
				<Typography variant="meta" color="mutedForeground">
					{t(barrier)}
				</Typography>
			) : (
				<View style={{ gap: 12 }}>
					<ErrorText>{error ? t(error) : null}</ErrorText>
					<Button
						variant="secondary"
						label={t('expenses.row.delete')}
						busy={busy}
						onPress={confirmDelete}
					/>
				</View>
			)}
		</>
	);
}

function Fact({
	label,
	first = false,
	children,
}: {
	label: string;
	first?: boolean;
	children: ReactNode;
}) {
	return (
		<View accessible>
			<Row first={first} style={{ minHeight: 52 }}>
				<Typography color="mutedForeground">{label}</Typography>
				<View
					style={{
						flex: 1,
						flexDirection: 'row',
						alignItems: 'center',
						justifyContent: 'flex-end',
						gap: 8,
					}}
				>
					{children}
				</View>
			</Row>
		</View>
	);
}
