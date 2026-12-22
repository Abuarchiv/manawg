import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { toBerlinDayKey } from '@/core/utils/berlin-day';
import type { Expense } from '@/features/expenses/expense-types';
import { OwnBalance, SettleRow } from '~/components/balance';
import { NoExpenses } from '~/components/expense-empty';
import { ExpenseRow } from '~/components/expense-row';
import { Moving } from '~/components/motion';
import { Screen, Section } from '~/components/screen';
import { ExpensesSkeleton } from '~/components/skeleton';
import { AddButton, Button, Card, Typography } from '~/components/ui';
import { API_URL } from '~/lib/config';
import { dayLabel } from '~/lib/day-label';
import { useT } from '~/lib/i18n';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FONT, GUTTER } from '~/lib/theme';
import { useOwnBalances } from '~/lib/use-own-balances';

/** The list is not virtualised, so older entries open in the web app. */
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
	const { own, others } = useOwnBalances();
	const list = expenses.data?.expenses ?? [];

	return (
		<Screen
			title={t('expenses.page.title')}
			queries={[expenses, members]}
			loadError={{ key: 'common.loadError.lead.expenses' }}
			skeleton={<ExpensesSkeleton />}
			action={
				list.length > 0 ? (
					<AddButton label={t('expenses.page.add')} onPress={() => router.push('/new-expense')} />
				) : null
			}
		>
			{() =>
				list.length === 0 ? (
					<NoExpenses />
				) : (
					<LayoutAnimationConfig skipEntering>
						<OwnBalance own={own} />
						{others.length > 0 ? (
							<Section title={t('expenses-debts.summary.otherPayments')}>
								<Card>
									{others.map((debt, index) => (
										<Moving key={`${debt.currency}:${debt.fromId}:${debt.toId}`}>
											<SettleRow debt={debt} first={index === 0} />
										</Moving>
									))}
								</Card>
							</Section>
						) : null}
						<Section title={t('expenses.history.heading')}>
							<History expenses={list.slice(0, HISTORY_LIMIT)} />
							{list.length > HISTORY_LIMIT ? (
								<View style={{ marginTop: 6 }}>
									<Button
										variant="secondary"
										label={t('native.expenseOlder')}
										onPress={() =>
											void WebBrowser.openBrowserAsync(
												`${API_URL}/wg/${encodeURIComponent(flat.code)}/expenses`,
											)
										}
									/>
								</View>
							) : null}
						</Section>
					</LayoutAnimationConfig>
				)
			}
		</Screen>
	);
}

function History({ expenses }: { expenses: Expense[] }) {
	const t = useT();
	return (
		<Card style={{ paddingBottom: 4 }}>
			{byDay(expenses).map((group) => (
				<Moving key={group.day}>
					<Typography
						variant="meta"
						color="mutedForeground"
						accessibilityRole="header"
						style={{
							fontFamily: FONT.semibold,
							paddingHorizontal: GUTTER,
							paddingTop: 16,
							paddingBottom: 4,
						}}
					>
						{dayLabel(group.day, t)}
					</Typography>
					{group.expenses.map((expense, index) => (
						<Moving key={expense.id}>
							<ExpenseRow expense={expense} first={index === 0} />
						</Moving>
					))}
				</Moving>
			))}
		</Card>
	);
}
