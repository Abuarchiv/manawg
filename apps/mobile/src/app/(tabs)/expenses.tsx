import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { formatEuroCents } from '@/core/utils/money';
import { formatShortDate } from '@/core/utils/time';
import { computeNetBalances, simplifyDebts } from '@/features/expenses/debt-reduction';
import type { Expense } from '@/features/expenses/expense-types';
import { EmptyState, Screen, Section } from '~/components/screen';
import { Avatar, Card, Icon, Row, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { type Member, useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { RADIUS, TOUCH, useColors } from '~/lib/theme';

/** Older entries stay in the web app until the list here is virtualised. */
const HISTORY_LIMIT = 100;

export default function Expenses() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const colors = useColors();
	const expenses = useExpenses();
	const members = useMembers();

	return (
		<Screen
			title={t('expenses.page.title')}
			queries={[expenses, members]}
			loadError={{ key: 'common.loadError.lead.expenses' }}
			action={
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t('expenses.page.add')}
					onPress={() => router.push('/new-expense')}
					style={{
						width: TOUCH,
						height: TOUCH,
						borderRadius: RADIUS.control,
						alignItems: 'center',
						justifyContent: 'center',
						backgroundColor: colors.primary,
					}}
				>
					<Icon name={{ ios: 'plus', android: 'add', web: 'add' }} color="primaryForeground" />
				</Pressable>
			}
		>
			{() => {
				const roster = members.data?.members ?? [];
				const list = expenses.data?.expenses ?? [];
				return (
					<>
						<Balances members={roster} expenses={list} payments={expenses.data?.payments ?? []} />
						<Section title={t('expenses.history.heading')}>
							{list.length === 0 ? (
								<EmptyState
									title={t('expenses.history.emptyTitle')}
									hint={t('expenses.history.emptyBody')}
								/>
							) : (
								<Card>
									{list.slice(0, HISTORY_LIMIT).map((expense, index) => (
										<ExpenseRow
											key={expense.id}
											expense={expense}
											first={index === 0}
											payer={roster.find((member) => member.id === expense.paidByMemberId)}
											ownId={flat.memberId}
										/>
									))}
								</Card>
							)}
						</Section>
					</>
				);
			}}
		</Screen>
	);
}

function Balances({
	members,
	expenses,
	payments,
}: {
	members: Member[];
	expenses: Expense[];
	payments: Parameters<typeof computeNetBalances>[2];
}) {
	const t = useT();
	const { memberId } = useFlat();
	// Same input as the web app: moved-out members still count while they owe or are owed.
	const balances = computeNetBalances(expenses, members, payments);
	const own = balances.filter((entry) => entry.memberId === memberId && entry.cents !== 0);
	const debts = simplifyDebts(balances);
	return (
		<>
			<Card style={{ padding: 16, gap: 2 }}>
				<Typography variant="meta" color="mutedForeground">
					{t('expenses-debts.summary.title')}
				</Typography>
				{own.length === 0 ? (
					<Typography variant="title">{t('expenses-debts.summary.settled')}</Typography>
				) : (
					own.map((entry) => (
						<Typography
							key={entry.currency}
							variant="title"
							color={entry.cents > 0 ? 'settled' : 'destructiveText'}
							style={{ fontVariant: ['tabular-nums'] }}
						>
							{t(entry.cents > 0 ? 'expenses-debts.summary.owed' : 'expenses-debts.summary.owe')}{' '}
							{formatEuroCents(Math.abs(entry.cents), entry.currency, { locale })}
						</Typography>
					))
				)}
			</Card>
			{debts.length > 0 ? (
				<Section title={t('expenses-debts.summary.howToSettle')}>
					<Card>
						{debts.map((debt, index) => (
							<Row key={`${debt.currency}:${debt.fromId}:${debt.toId}`} first={index === 0}>
								<Avatar name={debt.fromName} />
								<Typography style={{ flex: 1 }}>
									{t('expenses-debts.debtLine', {
										debtorSelf: debt.fromId === memberId ? 'yes' : 'no',
										debtor: debt.fromName,
										creditorSelf: debt.toId === memberId ? 'yes' : 'no',
										creditor: debt.toName,
									})}
								</Typography>
								<Typography variant="amount">
									{formatEuroCents(debt.cents, debt.currency, { locale })}
								</Typography>
							</Row>
						))}
					</Card>
				</Section>
			) : null}
		</>
	);
}

function ExpenseRow({
	expense,
	first,
	payer,
	ownId,
}: {
	expense: Expense;
	first: boolean;
	payer: Member | undefined;
	ownId: string;
}) {
	const t = useT();
	const name = payer?.name ?? t('common.unknownPerson');
	const paidBy = t('expenses.row.paidBy', {
		who: expense.paidByMemberId === ownId ? 'self' : 'other',
		name,
	});
	return (
		<Row first={first}>
			<Avatar name={name} />
			<View style={{ flex: 1 }}>
				<Typography numberOfLines={2}>{expense.description}</Typography>
				<Typography variant="meta" color="mutedForeground">
					{`${paidBy} · ${formatShortDate(expense.occurredAt, undefined, locale)}`}
				</Typography>
			</View>
			<Typography variant="amount">
				{formatEuroCents(expense.amountCents, expense.currency, { locale })}
			</Typography>
		</Row>
	);
}
