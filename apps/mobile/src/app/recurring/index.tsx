import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { formatMoney } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { monthlyLoad } from '@/features/expenses/monthly-load';
import { SheetFallback } from '~/components/expense-sheet';
import { Glyph } from '~/components/glyph';
import { QuietCard } from '~/components/lead';
import { Money } from '~/components/money';
import { LeftOutRow, RecurringRow } from '~/components/recurring-row';
import { Section } from '~/components/screen';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { ThingTile } from '~/components/thing';
import { Button, Row, RowWords, Tappable, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { useMembers, useRecurring } from '~/lib/queries';
import { useRecurringSuggestion } from '~/lib/recurring-hints';
import { useFlat } from '~/lib/session';
import { FACE, TOUCH, useColors } from '~/lib/theme';

/** Typical fixed costs of a flat; each opens the form with its name filled in. */
const SUGGESTIONS = ['rent', 'electricity', 'internet', 'streaming'] as const;

/** What the flat pays again and again: the sum per month, what comes next, and what is paused. */
export default function Recurring() {
	const t = useT();
	const router = useRouter();
	const recurring = useRecurring();
	const members = useMembers();
	const items = recurring.data?.recurringExpenses ?? [];
	const byDay = [...items].sort((a, b) => a.nextDueAt.localeCompare(b.nextDueAt));
	const active = byDay.filter((item) => item.pausedAt === null);
	const paused = byDay.filter((item) => item.pausedAt !== null);
	const loaded = recurring.data && members.data;
	return (
		<Sheet
			title={t('expenses-recurring.page.title')}
			close={t('shell.ui.close')}
			footer={
				loaded ? (
					<Button
						size="large"
						label={t('expenses-recurring.page.add')}
						onPress={() => router.navigate('/new-recurring')}
					/>
				) : null
			}
		>
			<ScrollView contentContainerStyle={SHEET_BODY}>
				{!loaded ? (
					<SheetFallback
						queries={[recurring, members]}
						lead={{ key: 'expenses-recurring.page.loadError.lead' }}
						gone="expenses.notices.templateGone"
					/>
				) : items.length === 0 ? (
					<>
						<Suggestion />
						<Nothing />
					</>
				) : (
					<>
						<PerMonth />
						<LeftOutRow />
						<Suggestion />
						{active.length > 0 ? (
							<Section title={t('expenses-recurring.list.next')}>
								<View>
									{active.map((item) => (
										<RecurringRow key={item.id} item={item} />
									))}
								</View>
								{active.some((item) => item.intervalMonths > 1) ? (
									<Typography variant="meta" color="mutedForeground">
										{t('expenses-recurring.list.prorated')}
									</Typography>
								) : null}
							</Section>
						) : null}
						{paused.length > 0 ? (
							<Section title={t('expenses-recurring.list.paused')}>
								<View>
									{paused.map((item) => (
										<RecurringRow key={item.id} item={item} />
									))}
								</View>
							</Section>
						) : null}
					</>
				)}
			</ScrollView>
		</Sheet>
	);
}

/** The sum of all that is not paused; what comes less often counts with its part of a month. */
function PerMonth() {
	const t = useT();
	const flat = useFlat();
	const items = useRecurring().data?.recurringExpenses ?? [];
	const sums = [...monthlyLoad(items, flat.memberId)];
	const shown =
		sums.length > 0 ? sums : [[flat.currency, { totalCents: 0, mineCents: 0 }] as const];
	return (
		<View style={{ gap: 4 }}>
			<Typography>{t('expenses-recurring.page.perMonth')}</Typography>
			{shown.map(([currency, { totalCents, mineCents }]) => (
				<View key={currency}>
					<Money variant="display" cents={Math.round(totalCents)} currency={currency} />
					<Typography color="mutedForeground">
						{t('expenses-recurring.row.ownShare', {
							amount: formatMoney(Math.round(mineCents), currency, { locale }),
						})}
					</Typography>
				</View>
			))}
		</View>
	);
}

/** An expense the signed-in person enters every month: one tap opens the form with its values. */
function Suggestion() {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const { found, dismiss } = useRecurringSuggestion();
	if (!found) return null;
	const { description: name, category, amountCents, currency } = found.values;
	return (
		<View style={{ flexDirection: 'row', alignItems: 'center' }}>
			<Row
				style={{ flex: 1 }}
				onPress={() =>
					router.navigate({ pathname: '/new-recurring', params: { suggested: 'yes' } })
				}
			>
				<ThingTile thing={expensePicture(name, category, locale)} size={FACE.row} />
				<RowWords
					title={t('expenses-recurring.found.row', { name })}
					detail={t('expenses-recurring.found.detail', {
						amount: formatMoney(amountCents, currency, { locale }),
						count: found.count,
					})}
				/>
			</Row>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={t('expenses-recurring.found.dismiss', { name })}
				onPress={() => dismiss(found.key)}
				style={{
					width: TOUCH,
					height: TOUCH,
					marginRight: -12,
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<Glyph name="close" size={18} color={colors.mutedForeground} />
			</Tappable>
		</View>
	);
}

/** Nothing set up yet: what this is for, and the usual ones to start with. */
function Nothing() {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	return (
		<>
			<QuietCard
				thing="bulb"
				title={t('expenses-recurring.list.emptyTitle')}
				detail={t('expenses-recurring.list.emptyHint')}
			/>
			<Section title={t('expenses-recurring.list.suggestions')}>
				<View>
					{SUGGESTIONS.map((key) => {
						const description = t(`expenses-recurring.list.suggestion.${key}`);
						return (
							<Row
								key={key}
								onPress={() =>
									router.navigate({ pathname: '/new-recurring', params: { description } })
								}
							>
								<ThingTile thing={expensePicture(description, 'housing', locale)} size={FACE.row} />
								<RowWords title={description} />
								<Glyph name="plus" size={20} color={colors.mutedForeground} />
							</Row>
						);
					})}
				</View>
			</Section>
		</>
	);
}
