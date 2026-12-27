import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { newestAndOlder } from '@/features/expenses/components/ledger/ledger-days';
import { MoneyStage, SettleRow } from '~/components/balance';
import { NoExpenses } from '~/components/expense-empty';
import { ExpenseRow } from '~/components/expense-row';
import { Moving } from '~/components/motion';
import { PaymentRow } from '~/components/payment-row';
import { Screen, Section } from '~/components/screen';
import { Fold } from '~/components/section-head';
import { ExpensesSkeleton } from '~/components/skeleton';
import { Button } from '~/components/ui';
import { API_URL } from '~/lib/config';
import { type Entry, recentHistory } from '~/lib/history';
import { locale, useT } from '~/lib/i18n';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useOwnBalances } from '~/lib/use-own-balances';

/** The list is not virtualised, so older entries open in the web app. */
const HISTORY_LIMIT = 100;
/** So few entries of a month stay in sight. */
const FEW = 2;

export default function Expenses() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const expenses = useExpenses();
	const members = useMembers();
	const { own, others } = useOwnBalances();
	const list = expenses.data?.expenses ?? [];
	const { newest, older } = newestAndOlder(
		recentHistory(list, expenses.data?.payments ?? [], HISTORY_LIMIT),
		{ locale },
	);

	// The limit may cut the oldest month, so its number would be too small.
	const cutMonth = list.length > HISTORY_LIMIT ? older.at(-1) : undefined;

	return (
		<Screen
			title={t('shell.nav.finance')}
			queries={[expenses, members]}
			loadError={{ key: 'common.loadError.lead.expenses' }}
			skeleton={<ExpensesSkeleton />}
			main={{ label: t('expenses.page.add'), onPress: () => router.push('/new-expense') }}
		>
			{() =>
				list.length === 0 ? (
					<NoExpenses />
				) : (
					<LayoutAnimationConfig skipEntering>
						<MoneyStage own={own} />
						{others.length > 0 ? (
							<Section title={t('native.otherPayments')}>
								<View>
									{others.map((debt) => (
										<Moving key={`${debt.currency}:${debt.fromId}:${debt.toId}`}>
											<SettleRow debt={debt} />
										</Moving>
									))}
								</View>
							</Section>
						) : null}
						<Section title={t('expenses.history.heading')}>
							<Entries entries={newest} />
							{older.map((month) => (
								<Fold
									key={month.key}
									title={t(month.label)}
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
							{list.length > HISTORY_LIMIT ? (
								<Button
									variant="secondary"
									label={t('native.expenseOlder')}
									onPress={() =>
										void WebBrowser.openBrowserAsync(
											`${API_URL}/wg/${encodeURIComponent(flat.code)}/expenses`,
										)
									}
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
