import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Alert, View } from 'react-native';
import { formatMoney } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { dayLabel } from '@/features/expenses/components/ledger/ledger-days';
import type { Expense, ExpenseSplit } from '@/features/expenses/expense-types';
import { ExpenseSheet, SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { LeadCard, LeadPhoto, LeadWords, PersonPanel } from '~/components/lead';
import { Money } from '~/components/money';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, MemberAvatar, Row, RowWords, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { openReport } from '~/lib/open-report';
import { usePeople } from '~/lib/people';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE } from '~/lib/theme';
import { canDelete, useDeleteExpense } from '~/lib/use-delete-expense';
import { useOwnBalances } from '~/lib/use-own-balances';
import { useToday } from '~/lib/use-today';

export default function ExpenseDetail() {
	const t = useT();
	const { id } = useLocalSearchParams<{ id: string }>();
	const expenses = useExpenses();
	const members = useMembers();
	const found = expenses.data?.expenses.find((item) => item.id === id);
	// Stays on the sheet while it slides away after the expense has left the list.
	const [shown, setShown] = useState(found);
	if (found && found !== shown) setShown(found);
	const expense = found ?? shown;
	return (
		<ExpenseSheet title={t('expenses.row.sheetTitle')}>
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
	const router = useRouter();
	const close = useCloseSheet();
	const show = useSnackbar();
	const { find, people } = usePeople();
	const { offset } = useOwnBalances();
	const today = useToday();
	const { remove, busy, error } = useDeleteExpense({
		onDeleted: () => {
			close();
			show({ text: t('expenses.notices.deleted') });
		},
	});
	const payer = expense.paidByMemberId;
	const isPayer = payer === flat.memberId;
	const payerName = find(payer)?.name ?? t('common.unknownPerson');
	const { description } = expense;
	const paidOn = new Date(expense.occurredAt);
	const money = (cents: number) => formatMoney(cents, expense.currency, { locale });
	const nameOf = (id: string) =>
		id === flat.memberId ? t('expenses.row.you') : (find(id)?.name ?? t('common.unknownPerson'));
	// Everyone keeps their place: the signed-in person first, then the order of the flat.
	const place = (split: ExpenseSplit) =>
		split.debtorMemberId === flat.memberId
			? -1
			: people.findIndex((person) => person.id === split.debtorMemberId);
	const splits = [...expense.splits].sort((a, b) => place(a) - place(b));
	const status = (split: ExpenseSplit) =>
		split.debtorMemberId === payer
			? t('expenses.row.statusOwn')
			: split.amountCents === 0
				? t('expenses.row.statusNone')
				: split.settledAt !== null
					? t('expenses.row.statusPaid')
					: offset.has(split.id)
						? t('expenses.row.statusOffset')
						: t(isPayer ? 'expenses.row.statusOpenToYou' : 'expenses.row.statusOpen');

	function confirmDelete() {
		Alert.alert(
			t('expenses.row.deleteTitle'),
			t('expenses.row.deleteBody', {
				description,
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
			<PersonPanel name={find(payer)?.name ?? null}>
				<LeadCard center>
					<LeadPhoto thing={expensePicture(description, expense.category, locale)} />
					<LeadWords>
						<Typography variant="strong" accessibilityRole="header">
							{description}
						</Typography>
						<Typography variant="meta" color="mutedForeground">
							{isPayer
								? t('expenses.row.paidByYou')
								: t('expenses.row.paidBy', { name: payerName })}
						</Typography>
						<View style={{ marginTop: 12 }}>
							<Money variant="title" cents={expense.amountCents} currency={expense.currency} />
						</View>
					</LeadWords>
				</LeadCard>
			</PersonPanel>
			<View>
				{splits.map((split) => (
					<View key={split.id} accessible>
						<Row>
							<MemberAvatar name={find(split.debtorMemberId)?.name ?? '?'} size={FACE.row} />
							<RowWords title={nameOf(split.debtorMemberId)} detail={status(split)} />
							<Typography variant="amount">{money(split.amountCents)}</Typography>
						</Row>
					</View>
				))}
			</View>
			<View>
				<Fact label={t('expenses-form.fields.date')}>
					{Number.isNaN(paidOn.getTime())
						? t('expenses.history.unknownDate')
						: t(dayLabel(paidOn, new Date(today), locale))}
				</Fact>
				<Fact label={t('expenses-form.fields.category')}>
					{t(`expenses.categories.${expense.category}`)}
				</Fact>
			</View>
			{isPayer || canDelete(expense, flat.memberId) ? (
				<View style={{ gap: 12 }}>
					<ErrorText>{error ? t(error) : null}</ErrorText>
					{isPayer ? (
						<Button
							variant="secondary"
							size="large"
							label={t('expenses.row.edit')}
							disabled={busy}
							onPress={() =>
								router.navigate({ pathname: '/new-expense', params: { id: expense.id } })
							}
						/>
					) : null}
					{canDelete(expense, flat.memberId) ? (
						<Button
							variant="plain"
							label={t('expenses.row.delete')}
							busy={busy}
							onPress={confirmDelete}
						/>
					) : null}
				</View>
			) : null}
			{/* Somebody else can have entered what this person paid. */}
			{expense.authorMemberId === flat.memberId ? null : (
				<Button
					variant="plain"
					label={t('native.report')}
					onPress={() => openReport('expense', expense.id)}
				/>
			)}
		</>
	);
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<View accessible>
			<Row style={{ justifyContent: 'space-between', minHeight: 48 }}>
				<Typography>{label}</Typography>
				<Typography variant="strong" style={{ flexShrink: 1, textAlign: 'right' }}>
					{children}
				</Typography>
			</Row>
		</View>
	);
}
