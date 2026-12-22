import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { mutationError } from '@/core/http/error-codes';
import { formatEuroCents } from '@/core/utils/money';
import {
	cashVoidError,
	settlementError,
} from '@/features/expenses/components/debts/settlement-errors';
import type { ReminderHistoryItem } from '@/features/expenses/expense-types';
import { canSendReminder, REMINDER_COOLDOWN_HOURS } from '@/features/expenses/reminders';
import type { Message } from '@/shared/i18n/message';
import { useSnackbar } from '~/components/snackbar';
import { api, errorCode } from '~/lib/api';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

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
	const [busy, setBusy] = useState<'record' | 'remind' | null>(null);
	const [error, setError] = useState<Message | null>(null);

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
			setError(failure(errorCode(cause)));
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
				const payment = await idempotent('record', JSON.stringify(body), (idempotencyKey) =>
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
						amount: formatEuroCents(payment.amountCents, debt.currency, { locale }),
						name: debt.name,
					}),
					action: { label: t('shell.ui.undo'), onPress: () => void undo(payment.paymentId) },
				});
			},
			settlementError,
		);

	async function undo(paymentId: string) {
		try {
			await idempotent('undo', paymentId, (idempotencyKey) =>
				api(flatPath(flat, `payments/manual/${paymentId}`), {
					method: 'DELETE',
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			show({ text: t('native.settleUndone') });
		} catch (cause) {
			show({ text: t(cashVoidError(errorCode(cause))) });
		} finally {
			reload();
		}
	}

	const remind = (debt: OwnDebt) =>
		run(
			'remind',
			async () => {
				const body = {
					debtorMemberId: debt.memberId,
					creditorMemberId: flat.memberId,
					currency: debt.currency,
				};
				// A missing push is no failure: the server sends a mail instead.
				await idempotent('remind', JSON.stringify(body), (idempotencyKey) =>
					api(flatPath(flat, 'reminders'), {
						method: 'POST',
						body,
						memberId: flat.memberId,
						idempotencyKey,
					}),
				);
				void client.invalidateQueries({ queryKey: flatKey(flat, 'reminders') });
				onDone();
				show({ text: t('expenses-debts.remind.sentTo', { name: debt.name }) });
			},
			reminderError,
		);

	return { record, remind, busy, error };
}
