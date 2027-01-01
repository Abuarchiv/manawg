import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { formatMoney } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { recurringActionError, recurringDeleteError } from '@/features/expenses/recurring-errors';
import { canManageRecurringTemplate } from '@/features/expenses/recurring-expenses';
import { templatesMissingPeople } from '@/features/expenses/recurring-missing';
import { recurringDay } from '@/features/expenses/recurring-status';
import { listFormat } from '@/shared/i18n/intl';
import type { Message } from '@/shared/i18n/message';
import { ActionRow } from '~/components/action-row';
import { ExpenseSheet, Fact, SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { LeadCard, LeadPhoto, LeadWords, PersonPanel } from '~/components/lead';
import { Money } from '~/components/money';
import { useRecurringStatus } from '~/components/recurring-row';
import { SectionHead } from '~/components/section-head';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, MemberAvatar, Row, RowWords, Typography } from '~/components/ui';
import { confirm } from '~/lib/confirm';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { type Member, useMembers, useRecurring } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE } from '~/lib/theme';
import { useIsOpen } from '~/lib/use-is-open';
import { useRecurringActions } from '~/lib/use-recurring-actions';

export default function RecurringDetail() {
	const t = useT();
	const { id } = useLocalSearchParams<{ id: string }>();
	const recurring = useRecurring();
	const members = useMembers();
	const found = recurring.data?.recurringExpenses.find((item) => item.id === id);
	// Stays on the sheet while it slides away after the fixed cost has left the list.
	const [shown, setShown] = useState(found);
	if (found && found !== shown) setShown(found);
	const item = found ?? shown;
	return (
		<ExpenseSheet title={t('expenses-recurring.page.title')}>
			{item && members.data ? (
				<Details item={item} members={members.data.members} isAdmin={members.data.viewerIsAdmin} />
			) : (
				<SheetFallback
					queries={[recurring, members]}
					lead={{ key: 'expenses-recurring.page.loadError.lead' }}
					gone="expenses.notices.templateGone"
				/>
			)}
		</ExpenseSheet>
	);
}

function Details({
	item,
	members,
	isAdmin,
}: {
	item: RecurringExpense;
	members: Member[];
	isAdmin: boolean;
}) {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const close = useCloseSheet();
	const isOpen = useIsOpen();
	const show = useSnackbar();
	const { find, people } = usePeople();
	const { status, paused } = useRecurringStatus(item);
	const { setPaused, remove, busy } = useRecurringActions();
	const [error, setError] = useState<Message | null>(null);
	const { description, currency, intervalMonths, paidByMemberId } = item;
	const money = (cents: number) => formatMoney(cents, currency, { locale });
	const nameOf = (id: string) =>
		id === flat.memberId
			? t('expenses-recurring.row.you')
			: (find(id)?.name ?? t('expenses-recurring.row.unknownPayer'));
	// The signed-in person first, then the order of the flat.
	const place = (id: string) =>
		id === flat.memberId ? -1 : people.findIndex((person) => person.id === id);
	const splits = [...item.splits].sort((a, b) => place(a.debtorMemberId) - place(b.debtorMemberId));
	const canManage = canManageRecurringTemplate(item, flat.memberId, isAdmin);
	const managers = members.filter(
		(member) => member.active && canManageRecurringTemplate(item, member.id, member.isAdmin),
	);
	/** Who can take in the signed-in person, who moved in after this was set up. */
	const canAdd = members.filter(
		(member) =>
			member.active &&
			templatesMissingPeople([item], members, {
				memberId: member.id,
				isAdmin: member.isAdmin,
			}).some((entry) => entry.missing.includes(flat.memberId)),
	);

	function refuse(message: Message) {
		if (isOpen()) setError(message);
		else show({ text: t(message) });
	}

	async function togglePause() {
		if (busy) return;
		setError(null);
		const code = await setPaused(item, !paused);
		if (code)
			return refuse(
				code === 'recurring_expense_not_found'
					? { key: 'expenses.notices.templateGone' }
					: recurringActionError(code),
			);
		show({
			text: t(paused ? 'expenses-recurring.notice.resumed' : 'expenses-recurring.notice.paused', {
				name: description,
			}),
		});
	}

	async function removeIt() {
		setError(null);
		const code = await remove(item);
		if (code) return refuse(recurringDeleteError(code));
		close();
		show({ text: t('expenses-recurring.notice.deleted', { name: description }) });
	}

	return (
		<>
			<PersonPanel name={find(paidByMemberId)?.name ?? null}>
				<LeadCard center>
					<LeadPhoto thing={expensePicture(description, item.category, locale)} />
					<LeadWords>
						<Typography variant="strong" accessibilityRole="header">
							{description}
						</Typography>
						<Typography variant="meta" color="mutedForeground">
							{status === 'paused' || status === 'pausedMovedOut'
								? t(`expenses-recurring.row.status.${status}`)
								: t('expenses-recurring.form.every', { months: intervalMonths })}
						</Typography>
						<View style={{ marginTop: 12 }}>
							<Money variant="title" cents={item.amountCents} currency={currency} />
						</View>
					</LeadWords>
				</LeadCard>
			</PersonPanel>
			{status === 'pausedMovedOut' || status === 'notBooked' ? (
				<Typography>
					{t(
						status === 'notBooked'
							? 'expenses-recurring.row.movedOutBlocked'
							: 'expenses-recurring.row.movedOutPaused',
					)}
				</Typography>
			) : null}
			<View>
				<Fact label={t('expenses-recurring.form.paidBy')}>{nameOf(paidByMemberId)}</Fact>
				{status === 'next' || status === 'overdue' ? (
					<Fact label={t('expenses-recurring.detail.nextBooking')}>
						{recurringDay(item.nextDueAt, intervalMonths, flat.timeZone, locale)}
					</Fact>
				) : null}
				{intervalMonths > 1 && !paused ? (
					<Fact label={t('expenses-recurring.detail.perMonth')}>
						{money(Math.round(item.amountCents / intervalMonths))}
					</Fact>
				) : null}
			</View>
			<View style={{ gap: 4 }}>
				<SectionHead>{t('expenses-recurring.split.legend')}</SectionHead>
				{splits.map((split) => (
					<View key={split.debtorMemberId} accessible>
						<Row>
							<MemberAvatar name={find(split.debtorMemberId)?.name ?? '?'} size={FACE.row} />
							<RowWords title={nameOf(split.debtorMemberId)} />
							<Typography variant="amount">{money(split.amountCents)}</Typography>
						</Row>
					</View>
				))}
			</View>
			{canManage ? (
				<View style={{ gap: 12 }}>
					<ErrorText>{error ? t(error) : null}</ErrorText>
					<Button
						variant="secondary"
						size="large"
						label={t('expenses-recurring.detail.edit')}
						disabled={busy !== null}
						onPress={() => router.navigate({ pathname: '/new-recurring', params: { id: item.id } })}
					/>
					<View>
						<ActionRow
							title={t(paused ? 'expenses-recurring.row.resume' : 'expenses-recurring.row.pause')}
							busy={busy === 'pause'}
							onPress={() => void togglePause()}
						/>
						<ActionRow
							title={t('expenses-recurring.deleteDialog.confirm')}
							destructive
							busy={busy === 'remove'}
							onPress={() =>
								confirm(t, {
									title: t('expenses-recurring.deleteDialog.title'),
									body: t('expenses-recurring.deleteDialog.description', { description }),
									action: t('expenses-recurring.deleteDialog.confirm'),
									onConfirm: () => void removeIt(),
								})
							}
						/>
					</View>
				</View>
			) : managers.length > 0 ? (
				<Typography variant="meta" color="mutedForeground">
					{t(
						canAdd.length > 0
							? 'expenses-recurring.missing.you'
							: 'expenses-recurring.row.notAllowed',
						{
							names: listFormat(locale, 'disjunction').format(
								(canAdd.length > 0 ? canAdd : managers).map((member) => member.name),
							),
						},
					)}
				</Typography>
			) : null}
		</>
	);
}
