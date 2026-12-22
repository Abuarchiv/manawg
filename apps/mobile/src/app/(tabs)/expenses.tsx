import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { toBerlinDayKey } from '@/core/utils/berlin-day';
import { formatEuroCents } from '@/core/utils/money';
import { computeNetBalances } from '@/features/expenses/debt-reduction';
import type { Expense } from '@/features/expenses/expense-types';
import { OwnBalance, SettleRow } from '~/components/balance';
import { EmptyState, Screen, Section } from '~/components/screen';
import { AddButton, Button, Card, DISC_INSET, Disc, Row, Typography } from '~/components/ui';
import { dayLabel } from '~/lib/day-label';
import { locale, useT } from '~/lib/i18n';
import { expenseGlyph } from '~/lib/item-glyph';
import { ownBalances } from '~/lib/own-balance';
import { usePeople } from '~/lib/people';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';

/** Older entries stay in the web app until the list here is virtualised. */
const HISTORY_LIMIT = 100;

function byDay(expenses: Expense[]): { day: string; expenses: Expense[] }[] {
	const days = new Map<string, Expense[]>();
	for (const expense of expenses) {
		const day = toBerlinDayKey(expense.occurredAt) ?? '';
		days.set(day, [...(days.get(day) ?? []), expense]);
	}
	return [...days].map(([day, list]) => ({ day, expenses: list }));
}

export default function Expenses() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const expenses = useExpenses();
	const members = useMembers();

	return (
		<Screen
			title={t('expenses.page.title')}
			queries={[expenses, members]}
			loadError={{ key: 'common.loadError.lead.expenses' }}
			action={
				(expenses.data?.expenses.length ?? 0) > 0 ? (
					<AddButton label={t('expenses.page.add')} onPress={() => router.push('/new-expense')} />
				) : null
			}
		>
			{() => {
				const list = expenses.data?.expenses ?? [];
				if (list.length === 0) {
					return (
						<EmptyState
							title={t('expenses.history.emptyTitle')}
							hint={t('expenses.history.emptyBody')}
						>
							<Button label={t('expenses.page.add')} onPress={() => router.push('/new-expense')} />
						</EmptyState>
					);
				}
				// Same input as the web app: moved-out members still count while they owe or are owed.
				const { own, others } = ownBalances(
					computeNetBalances(list, members.data?.members ?? [], expenses.data?.payments ?? []),
					flat.memberId,
				);
				return (
					<>
						<OwnBalance own={own} />
						{others.length > 0 ? (
							<Section title={t('expenses-debts.summary.otherPayments')}>
								<Card>
									{others.map((debt, index) => (
										<SettleRow
											key={`${debt.currency}:${debt.fromId}:${debt.toId}`}
											debt={debt}
											first={index === 0}
										/>
									))}
								</Card>
							</Section>
						) : null}
						<View style={{ gap: 20 }}>
							{byDay(list.slice(0, HISTORY_LIMIT)).map((group) => (
								<Section key={group.day} quiet title={dayLabel(group.day, t)}>
									<Card>
										{group.expenses.map((expense, index) => (
											<ExpenseRow key={expense.id} expense={expense} first={index === 0} />
										))}
									</Card>
								</Section>
							))}
						</View>
					</>
				);
			}}
		</Screen>
	);
}

/** Total and own share next to each other, because the share is what people look for. */
function ExpenseRow({ expense, first }: { expense: Expense; first: boolean }) {
	const t = useT();
	const flat = useFlat();
	const { find, colorOf } = usePeople();
	const payer = expense.paidByMemberId;
	const share = expense.splits.find((split) => split.debtorMemberId === flat.memberId);
	const money = (cents: number) => formatEuroCents(cents, expense.currency, { locale });
	return (
		<Row first={first} inset={DISC_INSET}>
			<Disc glyph={expenseGlyph(expense.description, expense.category)} color={colorOf(payer)} />
			<View style={{ flex: 1 }}>
				<Typography variant="strong" numberOfLines={2}>
					{expense.description}
				</Typography>
				<Typography variant="meta" color="mutedForeground">
					{t('native.paidBy', {
						who: payer === flat.memberId ? 'self' : 'other',
						name: find(payer)?.name ?? t('common.unknownPerson'),
					})}
				</Typography>
			</View>
			<View style={{ alignItems: 'flex-end' }}>
				<Typography variant="amount">{money(expense.amountCents)}</Typography>
				<Typography
					variant="meta"
					maxFontSizeMultiplier={1.5}
					color="mutedForeground"
					style={{ fontVariant: ['tabular-nums'] }}
				>
					{share
						? t('native.yourShare', { amount: money(share.amountCents) })
						: t('native.notYours')}
				</Typography>
			</View>
		</Row>
	);
}
