'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { BellIcon, CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { mutationError } from '@/core/http/error-codes';
import { createIdempotencyKey, shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import type { ReminderHistoryItem } from '@/features/expenses/expense-types';
import { canSendReminder, REMINDER_COOLDOWN_HOURS } from '@/features/expenses/reminders';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

type RemindButtonStatus = 'idle' | 'sending' | 'sent' | 'error' | 'cooldown' | 'optedOut';
type RemindResponseWarning =
	| null
	| 'notification_delivery_failed'
	| 'notification_delivery_unknown';
type RemindResponse = { reminder: { id: string }; warning: RemindResponseWarning };

interface RemindButtonProps {
	shareCode: string;
	debtorMemberId: string;
	creditorMemberId: string;
	currency: string;
	currentMemberId: string;
	onSent?: (reminderId: string) => void;
	/** The server rejected the request (429/403): the page reloads or remembers the person so it is not offered again. */
	onRejected?: (kind: 'cooldown' | 'optedOut') => void;
	primary?: boolean;
	label?: string;
	/** For the confirmation: "Reminder sent to Jona". */
	debtorName?: string;
	/** A round button with the bell; the state is its accessible name. */
	iconOnly?: boolean;
	className?: string;
}

const SUBJECT: Message = { key: 'expenses-debts.remind.errors.subject' };

function errorMessage(error: string): Message {
	if (error === 'reminder_cooldown') {
		return {
			key: 'expenses-debts.remind.errors.cooldown',
			values: { hours: REMINDER_COOLDOWN_HOURS },
		};
	}
	if (error === 'reminder_rate_limited') return { key: 'expenses-debts.remind.errors.rateLimited' };
	if (error === 'debtor_opted_out') return { key: 'expenses-debts.remind.errors.optedOut' };
	if (error === 'no_open_debt') return { key: 'expenses-debts.remind.errors.noOpenDebt' };
	if (error === 'not_a_member') return { key: 'expenses-debts.remind.errors.notAMember' };
	return mutationError(
		SUBJECT,
		error,
		{},
		{ key: 'expenses-debts.errors.sentence', values: { subject: SUBJECT } },
	);
}

function successMessage(warning: RemindResponseWarning): Message {
	if (warning === 'notification_delivery_failed')
		return { key: 'expenses-debts.remind.deliveryFailed' };
	if (warning === 'notification_delivery_unknown') {
		return { key: 'expenses-debts.remind.deliveryUnknown' };
	}
	return { key: 'expenses-debts.remind.sentPlain' };
}

export function RemindButton({
	shareCode,
	debtorMemberId,
	creditorMemberId,
	currency,
	currentMemberId,
	onSent,
	onRejected,
	primary = false,
	label: idleLabel,
	debtorName,
	iconOnly = false,
	className,
}: RemindButtonProps) {
	const toast = useToast();
	const t = useTranslations('expenses-debts.remind');
	const message = useMessage();
	const [tried, setStatus] = useState<RemindButtonStatus>('idle');
	const [feedback, setFeedback] = useState<Message | null>(null);
	const sendingRef = useRef(false);
	const requestKeyRef = useRef<string | null>(null);

	// Somebody who was reminded a moment ago cannot be again, which the button says before the tap.
	const { data: history } = useCachedFetch<{ reminders: ReminderHistoryItem[] }>(
		`/api/wg/${encodeURIComponent(shareCode)}/reminders`,
		{ memberId: currentMemberId },
	);
	const waits =
		tried === 'idle' &&
		history !== undefined &&
		!canSendReminder(debtorMemberId, creditorMemberId, history.reminders, undefined, currency)
			.allowed;
	const status = waits ? 'cooldown' : tried;
	const disabled =
		status === 'sending' || status === 'cooldown' || status === 'optedOut' || status === 'sent';

	async function handleClick(): Promise<void> {
		if (sendingRef.current || disabled) return;
		sendingRef.current = true;
		setStatus('sending');
		setFeedback(null);
		const idempotencyKey = requestKeyRef.current ?? createIdempotencyKey();
		if (!idempotencyKey) {
			const unavailable: Message = { key: 'expenses-debts.remind.keyUnavailable' };
			setStatus('error');
			setFeedback(unavailable);
			toast.error(message(unavailable), { key: 'remind' });
			sendingRef.current = false;
			return;
		}
		requestKeyRef.current = idempotencyKey;
		try {
			const res = await apiFetch<RemindResponse>(
				`/api/wg/${encodeURIComponent(shareCode)}/reminders`,
				{
					method: 'POST',
					memberId: currentMemberId,
					headers: { 'Idempotency-Key': idempotencyKey },
					body: JSON.stringify({ debtorMemberId, creditorMemberId, currency }),
				},
			);
			if (res.ok) {
				requestKeyRef.current = null;
				setStatus('sent');
				// The primary button switches to the next person immediately (remount): only a toast survives that.
				toast.success(
					res.data.warning || !debtorName
						? message(successMessage(res.data.warning))
						: t('sentTo', { name: debtorName }),
				);
				onSent?.(res.data.reminder.id);
				return;
			}
			if (shouldReleaseIdempotencyKey(res.status, res.error)) requestKeyRef.current = null;
			if (res.status === 429 && res.error === 'reminder_cooldown') {
				setStatus('cooldown');
				onRejected?.('cooldown');
			} else if (res.status === 403 && res.error === 'debtor_opted_out') {
				setStatus('optedOut');
				onRejected?.('optedOut');
			} else {
				setStatus('error');
			}
			const failure = errorMessage(res.error);
			setFeedback(failure);
			toast.error(message(failure), { key: 'remind' });
		} finally {
			sendingRef.current = false;
		}
	}

	let label = idleLabel ?? t('idle');
	if (status === 'sending') label = t('sending');
	else if (status === 'sent') label = t('sent');
	else if (status === 'cooldown') label = t('cooldown');
	else if (status === 'optedOut') label = t('optedOut');

	const icon =
		status === 'sending' ? (
			<Spinner data-icon="inline-start" aria-hidden />
		) : status === 'sent' ? (
			<CheckIcon data-icon="inline-start" />
		) : (
			<BellIcon data-icon="inline-start" />
		);
	if (iconOnly) {
		return (
			<Button
				type="button"
				variant="secondary"
				size="icon"
				className={className}
				aria-label={label}
				onClick={() => void handleClick()}
				disabled={disabled}
			>
				{icon}
			</Button>
		);
	}

	return (
		<div
			className={
				primary ? 'flex max-w-full flex-col gap-2' : 'flex max-w-full flex-col items-start gap-2'
			}
		>
			<Button
				type="button"
				variant={primary && status !== 'sent' ? 'default' : 'secondary'}
				size={primary ? 'default' : 'lg'}
				className={cn(
					primary ? 'h-auto min-h-11 w-full whitespace-normal py-2' : 'px-[min(1.5rem,5vw)]',
					className,
				)}
				onClick={() => void handleClick()}
				disabled={disabled}
			>
				{icon}
				{label}
			</Button>
			{/* Errors and hints already appear in the toast; inline only on the primary button, never twice in one row. */}
			{primary && feedback && status !== 'sent' && (
				<Alert
					role={status === 'error' ? 'alert' : 'status'}
					variant={status === 'error' ? 'destructive' : 'default'}
				>
					<AlertDescription className="whitespace-normal [overflow-wrap:break-word]">
						{message(feedback)}
					</AlertDescription>
				</Alert>
			)}
		</div>
	);
}
