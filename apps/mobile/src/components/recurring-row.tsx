import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { formatMoney } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { monthlyLoad } from '@/features/expenses/monthly-load';
import { recurringDay, recurringStatus } from '@/features/expenses/recurring-status';
import { listFormat } from '@/shared/i18n/intl';
import { Glyph } from '~/components/glyph';
import { PersonThing } from '~/components/person-thing';
import { ThingTile } from '~/components/thing';
import { MemberAvatar, nameLines, Row, RowWords, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useRecurring } from '~/lib/queries';
import { useLeftOut } from '~/lib/recurring-hints';
import { useFlat } from '~/lib/session';
import { FACE, useColors } from '~/lib/theme';
import { useToday } from '~/lib/use-today';

/** What the state of a fixed cost comes to today, for its row and its sheet. */
export function useRecurringStatus(item: RecurringExpense) {
	const { people } = usePeople();
	const { timeZone } = useFlat();
	const status = recurringStatus(item, people, timeZone, new Date(useToday()));
	return { status, paused: status === 'paused' || status === 'pausedMovedOut' };
}

/** One fixed cost: its picture, the day it is booked, the amount and the own share. */
export function RecurringRow({ item }: { item: RecurringExpense }) {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const { find } = usePeople();
	const { status, paused } = useRecurringStatus(item);
	const { description, intervalMonths, paidByMemberId } = item;
	const money = (cents: number) => formatMoney(cents, item.currency, { locale });
	const self = paidByMemberId === flat.memberId;
	const payerName = find(paidByMemberId)?.name;
	const payer = self
		? t('expenses-recurring.row.you')
		: (payerName ?? t('expenses-recurring.row.unknownPayer'));
	const day = recurringDay(item.nextDueAt, intervalMonths, flat.timeZone, locale);
	const own = item.splits.find((split) => split.debtorMemberId === flat.memberId)?.amountCents ?? 0;
	const detail = [
		status === 'next'
			? t('expenses-recurring.row.next', { day, payer: self ? 'you' : 'other', name: payer })
			: status === 'paused'
				? payer
				: t(`expenses-recurring.row.status.${status}`, { payer, date: day }),
		...(intervalMonths === 1
			? []
			: [t('expenses-recurring.row.interval', { months: intervalMonths })]),
	].join(', ');
	const share =
		own > 0
			? t('expenses-recurring.row.ownShare', { amount: money(own) })
			: t('expenses-recurring.row.withoutYou');
	const total = money(item.amountCents);
	return (
		<Row
			label={[description, total, detail, share].join(', ')}
			onPress={() => router.navigate(`/recurring/${item.id}`)}
		>
			<View style={paused ? { opacity: 0.45 } : null}>
				<PersonThing
					things={[expensePicture(description, item.category, locale)]}
					name={payerName}
				/>
			</View>
			<View style={{ flex: 1, minWidth: 0 }}>
				<View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
					<Typography variant="strong" numberOfLines={nameLines()} style={{ flex: 1, minWidth: 0 }}>
						{description}
					</Typography>
					<Typography variant="amount">{total}</Typography>
				</View>
				<Typography
					variant="meta"
					color={
						status === 'overdue' || status === 'notBooked' ? 'destructiveText' : 'mutedForeground'
					}
				>
					{detail}
				</Typography>
				<Typography variant="meta" color="mutedForeground">
					{share}
				</Typography>
			</View>
		</Row>
	);
}

/** Says that fixed costs leave out somebody who moved in later, and leads to taking them in. */
export function LeftOutRow() {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const { find } = usePeople();
	const { entries } = useLeftOut();
	const names = [...new Set(entries.flatMap((entry) => entry.missing))].map(
		(id) => find(id)?.name ?? '',
	);
	const [first] = names;
	if (first === undefined) return null;
	const list = listFormat(locale);
	return (
		<Row onPress={() => router.navigate('/recurring/shares')}>
			<MemberAvatar name={first} size={FACE.row} />
			<RowWords
				title={t('expenses-recurring.missing.row', {
					names: list.format(names),
					what:
						entries.length > 2
							? t('expenses-recurring.missing.several', { count: entries.length })
							: list.format(entries.map((entry) => entry.template.description)),
				})}
				detail={t('expenses-recurring.missing.rowDetail')}
			/>
			<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
		</Row>
	);
}

/** The way from the Money page to the fixed costs, with what they come to per month. */
export function RecurringEntry() {
	const t = useT();
	const flat = useFlat();
	const colors = useColors();
	const router = useRouter();
	const items = useRecurring().data?.recurringExpenses;
	const sums = [...monthlyLoad(items ?? [], flat.memberId)].map(([currency, { totalCents }]) =>
		formatMoney(Math.round(totalCents), currency, { locale }),
	);
	return (
		<View>
			<Row onPress={() => router.navigate('/recurring')}>
				<ThingTile thing="bulb" size={FACE.row} />
				<RowWords
					title={t('expenses-recurring.page.title')}
					detail={
						sums.length > 0
							? `${t('expenses-recurring.page.perMonth')} ${sums.join(', ')}`
							: items?.length === 0
								? t('expenses-recurring.list.emptyTitle')
								: undefined
					}
				/>
				<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
			</Row>
			<LeftOutRow />
		</View>
	);
}
