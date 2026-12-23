'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { resolveIdempotencyKey, shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { formatEuroCents, normalizeCurrency } from '@/core/utils/money';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import { useMessage } from '@/shared/i18n/message';
import { haptic } from '@/shared/lib/haptics';
import { settlementError } from './settlement-errors';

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

/** Long enough to see the coin arrive, short enough not to hold anyone up. */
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
	onSettled: (message?: string) => void;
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
	const message = useMessage();
	const money = (cents: number) => formatEuroCents(cents, debt.currency, { locale });
	const names = {
		fromSelf: debt.fromId === currentMemberId ? 'yes' : 'no',
		from: debt.fromName,
		to: debt.toName,
	};
	const [reviewOpen, setReviewOpen] = useState(true);
	/** The recorded payment, shown for a moment before the sheet closes. */
	const [paidCents, setPaidCents] = useState<number | null>(null);
	const [settling, setSettling] = useState(false);
	const [preview, setPreview] = useState<SettlementPreview | null>(null);
	const [error, setError] = useState<string | null>(null);
	const settlingRef = useRef(false);
	const reviewIdRef = useRef(0);
	const settlementRequestRef = useRef<PendingRequest | null>(null);
	const cashRequestRef = useRef<PendingRequest | null>(null);
	useEffect(() => {
		if (paidCents === null) return;
		const timer = window.setTimeout(() => setReviewOpen(false), DONE_MS);
		return () => window.clearTimeout(timer);
	}, [paidCents]);
	const endpoint = `/api/wg/${encodeURIComponent(shareCode)}/expenses/settle-batch`;
	const cashEndpoint = `/api/wg/${encodeURIComponent(shareCode)}/payments/manual`;

	/** Asks the server what can be recorded right now; what can be confirmed comes from here only. */
	async function review(): Promise<void> {
		const reviewId = ++reviewIdRef.current;
		setPreview(null);
		// apiFetch reports failures in its result and never throws.
		const res = await apiFetch<SettlementPreview>(
			`${endpoint}?${new URLSearchParams({ fromMemberId: debt.fromId, toMemberId: debt.toId, currency: normalizeCurrency(debt.currency) })}`,
			{ memberId: currentMemberId },
		);
		// A result for a sheet the user already closed, or an older check, is dropped.
		if (reviewId !== reviewIdRef.current) return;
		if (res.ok && res.data.netCents > 0) {
			setPreview(res.data);
		} else if (res.ok) {
			// Someone else recorded it meanwhile.
			setReviewOpen(false);
			onSettled(t('nothingOpen'));
		} else {
			setReviewOpen(false);
			toast.error(t('checkFailed'));
		}
	}

	/** Shows the error; amounts that changed meanwhile are checked again in place. */
	function fail(code: string): void {
		setError(message(settlementError(code)));
		if (code !== 'settlement_changed') return;
		onSettled();
		void review();
	}

	function finish(cents: number): void {
		haptic('medium');
		setPaidCents(cents);
	}

	async function settle(): Promise<void> {
		if (settlingRef.current || !preview || preview.settleableCents <= 0) return;
		settlingRef.current = true;
		setSettling(true);
		setError(null);
		const body = {
			fromMemberId: debt.fromId,
			toMemberId: debt.toId,
			currency: normalizeCurrency(debt.currency),
			expected: {
				currency: preview.currency,
				netCents: preview.netCents,
				settleableCents: preview.settleableCents,
				splits: preview.splits.map(({ id, amountCents, offset }) => ({
					id,
					amountCents,
					offset: offset === true,
				})),
			},
		};
		const idempotencyKey = idempotencyKeyFor(settlementRequestRef, body);
		if (!idempotencyKey) {
			setError(t('keyUnavailable'));
			settlingRef.current = false;
			setSettling(false);
			return;
		}
		try {
			const res = await apiFetch<SettleBatchResponse>(endpoint, {
				method: 'POST',
				memberId: currentMemberId,
				headers: { 'Idempotency-Key': idempotencyKey },
				body: JSON.stringify(body),
			});
			if (!res.ok) {
				if (shouldReleaseIdempotencyKey(res.status, res.error)) settlementRequestRef.current = null;
				fail(res.error);
				return;
			}
			settlementRequestRef.current = null;
			const { settled, settledCents, remainingCents, reason } = res.data;
			if (settled > 0) finish(settledCents ?? 0);
			else setReviewOpen(false);
			if (reason === 'no_direct_splits') onSettled(t('noDirectSplits'));
			else if (settled > 0 && remainingCents) {
				onSettled(
					t('recordedWithRemaining', {
						amount: money(settledCents ?? 0),
						remaining: money(remainingCents),
						...names,
					}),
				);
			} else if (settled > 0)
				onSettled(t('recorded', { amount: money(settledCents ?? 0), ...names }));
			else onSettled(t('nothingRecorded'));
		} finally {
			settlingRef.current = false;
			setSettling(false);
		}
	}

	/** Enter the whole net debt as a cash payment, for debts no single share can express. */
	async function settleCash(): Promise<void> {
		if (settlingRef.current || !preview || preview.netCents <= 0) return;
		settlingRef.current = true;
		setSettling(true);
		setError(null);
		const body = {
			fromMemberId: debt.fromId,
			toMemberId: debt.toId,
			currency: normalizeCurrency(debt.currency),
			expectedNetCents: preview.netCents,
		};
		const idempotencyKey = idempotencyKeyFor(cashRequestRef, body);
		if (!idempotencyKey) {
			setError(t('cashKeyUnavailable'));
			settlingRef.current = false;
			setSettling(false);
			return;
		}
		try {
			const res = await apiFetch<{ amountCents: number }>(cashEndpoint, {
				method: 'POST',
				memberId: currentMemberId,
				headers: { 'Idempotency-Key': idempotencyKey },
				body: JSON.stringify(body),
			});
			if (!res.ok) {
				if (shouldReleaseIdempotencyKey(res.status, res.error)) cashRequestRef.current = null;
				fail(res.error);
				return;
			}
			cashRequestRef.current = null;
			finish(res.data.amountCents);
			onSettled(t('cashRecorded', { amount: money(res.data.amountCents), ...names }));
		} finally {
			settlingRef.current = false;
			setSettling(false);
		}
	}

	function close(): void {
		if (settling) return;
		// Drops a check that is still running.
		reviewIdRef.current++;
		setReviewOpen(false);
	}

	return { reviewOpen, close, settling, preview, paidCents, error, review, settle, settleCash };
}
