import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { formatMoney, normalizeCurrency } from '@/core/utils/money';
import { ExpenseSheet, SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { PersonPanel } from '~/components/lead';
import { Money } from '~/components/money';
import { Button, ErrorText, MemberAvatar, Typography } from '~/components/ui';
import { shortDay } from '~/lib/day-label';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE } from '~/lib/theme';
import { useOwnBalances } from '~/lib/use-own-balances';
import { type OwnDebt, useReminderCooldown, useSettle } from '~/lib/use-settle';

export default function Settle() {
	const { memberId, currency } = useLocalSearchParams<{
		memberId: string;
		currency?: string;
	}>();
	const t = useT();
	const flat = useFlat();
	const close = useCloseSheet();
	const expenses = useExpenses();
	const members = useMembers();
	const { own, direct } = useOwnBalances();
	// The recorded debt stays on the sheet while it slides away.
	const [recorded, setRecorded] = useState<OwnDebt | null>(null);

	const balance = own.find((entry) => entry.currency === normalizeCurrency(currency));
	const part = balance?.parts.find((entry) => entry.id === memberId);
	const open =
		balance && part ? { ...part, memberId, currency: balance.currency, owed: balance.owed } : null;
	const debt = recorded ?? open;
	const remindable =
		debt?.owed === true &&
		direct.some(
			(entry) =>
				entry.fromId === memberId &&
				entry.toId === flat.memberId &&
				entry.currency === debt.currency,
		);

	return (
		<ExpenseSheet title={t('expenses-debts.review.title')}>
			{debt ? (
				<Debt
					debt={debt}
					remindable={remindable}
					onDone={() => {
						setRecorded(debt);
						close();
					}}
				/>
			) : (
				<SheetFallback queries={[expenses, members]} gone="native.settleNothing" />
			)}
		</ExpenseSheet>
	);
}

function Debt({
	debt,
	remindable,
	onDone,
}: {
	debt: OwnDebt;
	remindable: boolean;
	onDone: () => void;
}) {
	const t = useT();
	const flat = useFlat();
	const { find } = usePeople();
	const { record, remind, busy, error } = useSettle({ onDone });
	const reminder = useReminderCooldown(debt);
	const direction = debt.owed ? 'incoming' : 'outgoing';
	const line = t('native.settleLine', { direction, name: debt.name });
	// Someone who moved out cannot be reminded.
	const canRemind = remindable && find(debt.memberId)?.active === true;

	return (
		<>
			<PersonPanel name={debt.name} figure>
				<View
					accessible
					accessibilityLabel={`${line}, ${formatMoney(debt.cents, debt.currency, { locale })}`}
					style={{ gap: 6 }}
				>
					<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
						<MemberAvatar name={debt.name} size={FACE.reply} />
						<Typography style={{ flexShrink: 1 }}>{line}</Typography>
					</View>
					<Money variant="display" cents={debt.cents} currency={debt.currency} />
				</View>
			</PersonPanel>
			<Typography variant="meta" color="mutedForeground">
				{t('native.settleNoTransfer')}
			</Typography>
			<View style={{ gap: 12 }}>
				<ErrorText>{error ? t(error) : null}</ErrorText>
				<Button
					size="large"
					label={t('native.settleRecord', { direction })}
					busy={busy === 'record'}
					disabled={busy === 'remind'}
					onPress={() => void record(debt)}
				/>
				{canRemind && reminder.allowed ? (
					<Button
						variant="secondary"
						size="large"
						label={t('expenses-debts.remind.idle')}
						busy={busy === 'remind'}
						disabled={busy === 'record'}
						onPress={() => void remind(debt)}
					/>
				) : null}
				{canRemind && reminder.lastSentAt && reminder.nextAllowedAt ? (
					<Typography variant="meta" color="mutedForeground" style={{ textAlign: 'center' }}>
						{t('native.settleReminded', {
							sent: shortDay(reminder.lastSentAt.toISOString(), flat.timeZone),
							next: shortDay(reminder.nextAllowedAt.toISOString(), flat.timeZone),
						})}
					</Typography>
				) : null}
			</View>
		</>
	);
}
