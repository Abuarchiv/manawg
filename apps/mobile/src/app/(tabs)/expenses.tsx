import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { newestAndOlder } from '@/features/expenses/components/ledger/ledger-days';
import { MoneyStage, SettleRow } from '~/components/balance';
import { NoExpenses } from '~/components/expense-empty';
import { ExpenseRow } from '~/components/expense-row';
import { Moving } from '~/components/motion';
import { PaymentRow } from '~/components/payment-row';
import { RecurringEntry } from '~/components/recurring-row';
import { Screen, Section } from '~/components/screen';
import { Fold } from '~/components/section-head';
import { ExpensesSkeleton } from '~/components/skeleton';
import { Button } from '~/components/ui';
import { opening } from '~/lib/day-label';
import { type Entry, recentHistory } from '~/lib/history';
import { locale, useT } from '~/lib/i18n';
import { useExpenses, useMembers } from '~/lib/queries';
import { useOwnBalances } from '~/lib/use-own-balances';
import { useToday } from '~/lib/use-today';

/** The list is not virtualised, so older entries come in steps. */
const HISTORY_STEP = 100;
/** So few entries of a month, or payments between the others, stay in sight. */
const FEW = 2;

export default function Expenses() {
	const t = useT();
	const router = useRouter();
	const expenses = useExpenses();
	const members = useMembers();
	const { own, others } = useOwnBalances();
	const [limit, setLimit] = useState(HISTORY_STEP);
	const list = expenses.data?.expenses ?? [];
	const payments = expenses.data?.payments ?? [];
	const today = useToday();
	const { newest, older } = newestAndOlder(recentHistory(list, payments, limit), {
		locale,
		now: new Date(today),
	});

	// The limit may cut the oldest month, so its number would be too small.
	const cutMonth = list.length > limit ? older.at(-1) : undefined;

	return (
		<Screen
			title={t('shell.nav.finance')}
			queries={[expenses, members]}
			loadError={{ key: 'common.loadError.lead.expenses' }}
			skeleton={<ExpensesSkeleton />}
			main={{ label: t('expenses.page.add'), onPress: () => router.navigate('/new-expense') }}
		>
			{() =>
				// Payments stay when their expenses are deleted, and so does what they leave open.
				list.length === 0 && payments.length === 0 ? (
					<>
						<NoExpenses />
						<RecurringEntry />
					</>
				) : (
					<LayoutAnimationConfig skipEntering>
						<MoneyStage own={own} />
						<RecurringEntry />
						{others.length > 0 ? (
							<Fold
								title={t('native.otherPayments')}
								aside={String(others.length)}
								folds={others.length > FEW}
							>
								<View>
									{others.map((debt) => (
										<Moving key={`${debt.currency}:${debt.fromId}:${debt.toId}`}>
											<SettleRow debt={debt} />
										</Moving>
									))}
								</View>
							</Fold>
						) : null}
						<Section title={t('expenses.history.heading')}>
							<Entries entries={newest} />
							{older.map((month) => (
								<Fold
									key={month.key}
									title={opening(t(month.label))}
									aside={
										month === cutMonth
											? undefined
											: t(month.begun ? 'common.more' : 'settings.data.entries', {
													count: month.expenses.length,
												})
									}
									folds={month.expenses.length > FEW}
								>
									<Entries entries={month.expenses} />
								</Fold>
							))}
							{list.length > limit ? (
								<Button
									variant="secondary"
									label={t('native.expenseOlder')}
									onPress={() => setLimit(limit + HISTORY_STEP)}
								/>
							) : null}
						</Section>
					</LayoutAnimationConfig>
				)
			}
		</Screen>
	);
}

function Entries({ entries }: { entries: Entry[] }) {
	return (
		<View>
			{entries.map((entry) => (
				<Moving key={entry.key}>
					{entry.kind === 'expense' ? (
						<ExpenseRow expense={entry.expense} />
					) : (
						<PaymentRow payment={entry.payment} />
					)}
				</Moving>
			))}
		</View>
	);
}
