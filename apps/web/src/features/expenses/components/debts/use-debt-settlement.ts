'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import {
	createIdempotencyKey,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { formatMoney, normalizeCurrency } from '@/core/utils/money';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import { useMessage } from '@/shared/i18n/message';
import { haptic } from '@/shared/lib/haptics';
import { cashVoidError, settlementError } from './settlement-errors';

/** What the server can settle for a debt right now; the confirmation must match it. */
export interface SettlementPreview {
	currency: string;
	netCents: number;
	settleableCents: number;
	remainingCents: number;
	splits: Array<{ id: string; expenseId: string; amountCents: number; offset?: boolean }>;
	reason?: string;
}

interface SettleBatchResponse {
	settled: number;
	settledCents?: number;
	remainingCents?: number;
	reason?: string;
}

/** Long enough to read the confirmation, short enough not to hold anyone up. */
const DONE_MS = 950;

type PendingRequest = { fingerprint: string; key: string };

/**
 * The idempotency key for a request body: a retry of the same body reuses its key, anything else
 * gets a fresh one. Null when no key can be created.
 */
function idempotencyKeyFor(ref: MutableRefObject<PendingRequest | null>, body: unknown) {
	const fingerprint = JSON.stringify(body);
	const key = resolveIdempotencyKey(ref.current, fingerprint);
	if (key) ref.current = { fingerprint, key };
	return key;
}

interface DebtSettlementInput {
	debt: SimplifiedDebt;
	shareCode: string;
	currentMemberId: string;
	/** The lists behind the sheet are out of date. */
	onSettled: () => void;
}

/**
 * Manual settlement of one debt: review what can be settled, then confirm a payment that
 * already happened. A retry of the same confirmation reuses its idempotency key.
 */
export function useDebtSettlement({
	debt,
	shareCode,
	currentMemberId,
	onSettled,
}: DebtSettlementInput) {
	// Settle errors stay visible in the sheet (role=alert); a failed check closes it and says so.
	const toast = useToast();
	const locale = useLocale();
	const t = useTranslations('expenses-debts.settle');
	const tCash = useTranslations('expenses-debts.cash');
	const tShell = useTranslations('shell.ui');
	const message = useMessage();
	const money = (cents: number) => formatMoney(cents, debt.currency, { locale });
	const names = {
		fromSelf: debt.fromId === currentMemberId ? 'yes' : 'no',
		from: debt.fromName,
		to: debt.toName,
	};
	const [reviewOpen, setReviewOpen] = useState(true);
	/** The recorded payment, shown for a moment before the sheet closes. */
	const [paidCents, setPaidCents] = useState<number | null>(null);
	const [settling, setSettling] = useState(false);
	const [checking, setChecking] = useState(true);
	const [preview, setPreview] = useState<SettlementPreview | null>(null);
	/** Code of the last failure. */
	const [failure, setFailure] = useState<string | null>(null);
	const settlingRef = useRef(false);
	const reviewIdRef = useRef(0);
	const settlementRequestRef = useRef<PendingRequest | null>(null);
	const cashRequestRef = useRef<PendingRequest | null>(null);
	/** Waits for the closed sheet: over an open one a toast covers the page title and then jumps. */
	const farewellRef = useRef<(() => void) | null>(null);
	useEffect(() => {
		if (paidCents === null) return;
		const timer = window.setTimeout(() => setReviewOpen(false), DONE_MS);
		return () => window.clearTimeout(timer);
	}, [paidCents]);
	const endpoint = `/api/wg/${encodeURIComponent(shareCode)}/expenses/settle-batch`;
	const cashEndpoint = `/api/wg/${encodeURIComponent(shareCode)}/payments/manual`;

	function leave(farewell: () => void): void {
		farewellRef.current = farewell;
		setReviewOpen(false);
	}

	/** Asks the server what can be recorded right now; what can be confirmed comes from here only. */
	async function review(): Promise<void> {
		const reviewId = ++reviewIdRef.current;
		setChecking(true);
		// apiFetch reports failures in its result and never throws.
		const res = await apiFetch<SettlementPreview>(
			`${endpoint}?${new URLSearchParams({ fromMemberId: debt.fromId, toMemberId: debt.toId, currency: normalizeCurrency(debt.currency) })}`,
			{ memberId: currentMemberId },
		);
		// A result for a sheet the user already closed, or an older check, is dropped.
		if (reviewId !== reviewIdRef.current) return;
		if (res.ok && res.data.netCents > 0) {
			setPreview(res.data);
			setChecking(false);
		} else if (res.ok) {
			// Someone else recorded it meanwhile.
			leave(() => toast.info(t('nothingOpen')));
			onSettled();
		} else {
			leave(() => toast.error(t('checkFailed')));
		}
	}

	/** The button confirms; the words follow once the sheet is gone. */
	function finish(cents: number, recorded: string, onUndo?: () => void): void {
		haptic('medium');
		setPaidCents(cents);
		const undo = onUndo && { action: { label: tShell('undo'), onAction: onUndo } };
		farewellRef.current = () => toast.success(recorded, undo);
	}

	/** Takes back a cash payment that was just recorded, as its own sheet does later. */
	async function voidPayment(paymentId: string, paid: { amount: string }): Promise<void> {
		const idempotencyKey = createIdempotencyKey();
		if (!idempotencyKey) {
			toast.error(tCash('voidKeyUnavailable'));
			return;
		}
		const res = await apiFetch(`${cashEndpoint}/${encodeURIComponent(paymentId)}`, {
			method: 'DELETE',
			memberId: currentMemberId,
			headers: { 'Idempotency-Key': idempotencyKey },
		});
		if (res.ok) toast.success(tCash('voided', { ...paid, from: names.from, to: names.to }));
		else toast.error(message(cashVoidError(res.error)));
		onSettled();
	}

	async function record<T>(
		url: string,
		requestRef: MutableRefObject<PendingRequest | null>,
		body: object,
		onRecorded: (data: T) => void,
	): Promise<void> {
		if (settlingRef.current) return;
		settlingRef.current = true;
		setSettling(true);
		setFailure(null);
		try {
			const idempotencyKey = idempotencyKeyFor(requestRef, body);
			if (!idempotencyKey) {
				setFailure('key_unavailable');
				return;
			}
			const res = await apiFetch<T>(url, {
				method: 'POST',
				memberId: currentMemberId,
				headers: { 'Idempotency-Key': idempotencyKey },
				body: JSON.stringify(body),
			});
			if (!res.ok) {
				if (shouldReleaseIdempotencyKey(res.status, res.error)) requestRef.current = null;
				setFailure(res.error);
				if (res.error !== 'settlement_changed') return;
				// Checked again in place.
				void review();
			} else {
				requestRef.current = null;
				onRecorded(res.data);
			}
			onSettled();
		} finally {
			settlingRef.current = false;
			setSettling(false);
		}
	}

	const people = {
		fromMemberId: debt.fromId,
		toMemberId: debt.toId,
		currency: normalizeCurrency(debt.currency),
	};

	async function settle(): Promise<void> {
		if (!preview || preview.settleableCents <= 0) return;
		const expected = {
			currency: preview.currency,
			netCents: preview.netCents,
			settleableCents: preview.settleableCents,
			splits: preview.splits.map(({ id, amountCents, offset }) => ({
				id,
				amountCents,
				offset: offset === true,
			})),
		};
		await record<SettleBatchResponse>(
			endpoint,
			settlementRequestRef,
			{ ...people, expected },
			({ settled, settledCents = 0, remainingCents, reason }) => {
				if (settled === 0) {
					const why = reason === 'no_direct_splits' ? 'noDirectSplits' : 'nothingRecorded';
					leave(() => toast.info(t(why)));
				} else if (remainingCents) {
					const remaining = money(remainingCents);
					finish(
						settledCents,
						t('recordedWithRemaining', { amount: money(settledCents), remaining, ...names }),
					);
				} else finish(settledCents, t('recorded', { amount: money(settledCents), ...names }));
			},
		);
	}

	/** Enter the net debt, or the part of it that was paid, as a cash payment. */
	async function settleCash(cents: number): Promise<void> {
		if (!preview || preview.netCents <= 0) return;
		await record<{ paymentId: string; amountCents: number }>(
			cashEndpoint,
			cashRequestRef,
			{
				...people,
				expectedNetCents: preview.netCents,
				...(cents < preview.netCents && { amountCents: cents }),
			},
			({ paymentId, amountCents }) => {
				const paid = { amount: money(amountCents), ...names };
				const remaining = preview.netCents - amountCents;
				finish(
					amountCents,
					remaining > 0
						? t('recordedWithRemaining', { ...paid, remaining: money(remaining) })
						: t('recorded', paid),
					() => void voidPayment(paymentId, paid),
				);
			},
		);
	}

	/** Another amount was picked. That the open amounts changed stays true for both of them. */
	function forgetFailure(): void {
		if (failure !== 'settlement_changed') setFailure(null);
	}

	function close(): void {
		if (settling) return;
		// Drops a check that is still running.
		reviewIdRef.current++;
		setReviewOpen(false);
	}

	return {
		reviewOpen,
		close,
		checking,
		settling,
		preview,
		paidCents,
		error: failure && message(settlementError(failure)),
		forgetFailure,
		review,
		settle,
		settleCash,
		sayFarewell: () => farewellRef.current?.(),
	};
}
