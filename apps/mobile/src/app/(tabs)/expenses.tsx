import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { MoneyStage, SettleRow } from '~/components/balance';
import { NoExpenses } from '~/components/expense-empty';
import { ExpenseRow } from '~/components/expense-row';
import { Moving } from '~/components/motion';
import { PaymentRow } from '~/components/payment-row';
import { Screen, Section } from '~/components/screen';
import { ExpensesSkeleton } from '~/components/skeleton';
import { Button } from '~/components/ui';
import { API_URL } from '~/lib/config';
import { recentHistory } from '~/lib/history';
import { useT } from '~/lib/i18n';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useOwnBalances } from '~/lib/use-own-balances';

/** The list is not virtualised, so older entries open in the web app. */
const HISTORY_LIMIT = 100;

export default function Expenses() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const expenses = useExpenses();
	const members = useMembers();
	const { own, others } = useOwnBalances();
	const list = expenses.data?.expenses ?? [];
	const entries = recentHistory(list, expenses.data?.payments ?? [], HISTORY_LIMIT);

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
