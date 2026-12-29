import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { mutationError } from '@/core/http/error-codes';
import type { NotificationWarning } from '@/core/notifications/notification-warning';
import { formatMoney } from '@/core/utils/money';
import { settlementError } from '@/features/expenses/components/debts/settlement-errors';
import type { ReminderHistoryItem } from '@/features/expenses/expense-types';
import { canSendReminder, REMINDER_COOLDOWN_HOURS } from '@/features/expenses/reminders';
import type { Message } from '@/shared/i18n/message';
import { useSnackbar } from '~/components/snackbar';
import { api, errorCode } from '~/lib/api';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';
import { useIsOpen } from '~/lib/use-is-open';
import { useUndoPayment } from '~/lib/use-undo-payment';

/** An open debt seen from the signed-in person; `owed` means the other one owes. */
export type OwnDebt = {
	memberId: string;
	name: string;
	cents: number;
	currency: string;
	owed: boolean;
};

const REMIND_SUBJECT: Message = { key: 'expenses-debts.remind.errors.subject' };

function reminderError(code: string): Message {
	return mutationError(
		REMIND_SUBJECT,
		code,
		{
			debtor_opted_out: { key: 'expenses-debts.remind.errors.optedOut' },
			no_open_debt: { key: 'expenses-debts.remind.errors.noOpenDebt' },
			reminder_cooldown: {
				key: 'expenses-debts.remind.errors.cooldown',
				values: { hours: REMINDER_COOLDOWN_HOURS },
			},
		},
		{ key: 'expenses-debts.errors.sentence', values: { subject: REMIND_SUBJECT } },
	);
}

/** The reminders of the last days; the server accepts one per debt within the cooldown. */
export function useReminderCooldown(debt: OwnDebt) {
	const flat = useFlat();
	const history = useQuery({
		queryKey: flatKey(flat, 'reminders'),
		queryFn: () =>
			api<{ reminders: ReminderHistoryItem[] }>(flatPath(flat, 'reminders'), {
				memberId: flat.memberId,
			}),
		enabled: debt.owed,
	});
	return canSendReminder(
		debt.memberId,
		flat.memberId,
		history.data?.reminders ?? [],
		new Date(),
		debt.currency,
	);
}

/** Records or takes back a payment and reminds of one. The screen closes when it worked. */
export function useSettle({ onDone }: { onDone: () => void }) {
	const t = useT();
	const flat = useFlat();
	const client = useQueryClient();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const isOpen = useIsOpen();
	const [busy, setBusy] = useState<'record' | 'remind' | null>(null);
	const [error, setError] = useState<Message | null>(null);

	const undo = useUndoPayment();

	const reload = () => {
		void client.invalidateQueries({ queryKey: flatKey(flat, 'expenses') });
		void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
	};

	async function run(
		action: 'record' | 'remind',
		send: () => Promise<void>,
		failure: typeof reminderError,
	) {
		setBusy(action);
		setError(null);
		try {
			await send();
			successFeedback();
		} catch (cause) {
			const problem = failure(errorCode(cause));
			if (isOpen()) setError(problem);
			else show({ text: t(problem) });
			setBusy(null);
			errorFeedback();
			reload();
		}
	}

	const record = (debt: OwnDebt) =>
		run(
			'record',
			async () => {
				const body = {
					fromMemberId: debt.owed ? debt.memberId : flat.memberId,
					toMemberId: debt.owed ? flat.memberId : debt.memberId,
					currency: debt.currency,
					expectedNetCents: debt.cents,
				};
				const payment = await idempotent('record', sameBody(body), (idempotencyKey) =>
					api<{ paymentId: string; amountCents: number }>(flatPath(flat, 'payments/manual'), {
						method: 'POST',
						body,
						memberId: flat.memberId,
						idempotencyKey,
					}),
				);
				onDone();
				reload();
				show({
					text: t('native.settleRecorded', {
						direction: debt.owed ? 'incoming' : 'outgoing',
						amount: formatMoney(payment.amountCents, debt.currency, { locale }),
						name: debt.name,
					}),
					action: { label: t('shell.ui.undo'), onPress: () => void undo(payment.paymentId) },
				});
			},
			settlementError,
		);

	const remind = (debt: OwnDebt) =>
		run(
			'remind',
			async () => {
				const body = {
					debtorMemberId: debt.memberId,
					creditorMemberId: flat.memberId,
					currency: debt.currency,
				};
				const { warning } = await idempotent('remind', sameBody(body), (idempotencyKey) =>
					api<{ warning?: NotificationWarning }>(flatPath(flat, 'reminders'), {
						method: 'POST',
						body,
						memberId: flat.memberId,
						idempotencyKey,
					}),
				);
				void client.invalidateQueries({ queryKey: flatKey(flat, 'reminders') });
				onDone();
				show({
					text: !warning
						? t('expenses-debts.remind.sentTo', { name: debt.name })
						: t(
								warning === 'notification_delivery_failed'
									? 'expenses-debts.remind.deliveryFailed'
									: 'expenses-debts.remind.deliveryUnknown',
							),
				});
			},
			reminderError,
		);

	return { record, remind, busy, error };
}
