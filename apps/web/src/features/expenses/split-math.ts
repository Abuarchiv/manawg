/**
 * Splits an integer cent amount across debtors by largest remainder: everyone gets
 * floor(amount / n), the leftover cents (< n) go one each to the first debtors in input
 * order. Sums are exact and shares differ by at most 1 cent; callers rotate debtor order
 * for fairness. amount=1, n=2 yields [1, 0]; the 0 split is kept so the debtor stays part
 * of the expense.
 */

import { SHARE_WEIGHT_MIN } from '@/features/expenses/share-weights';

export interface DebtorShare {
	debtorMemberId: string;
	amountCents: number;
	/** Weight of a "shares" split; kept on recurring templates so a new amount re-splits. */
	shares?: number | undefined;
}

const MIN_AMOUNT_CENTS = 0;

/**
 * Splits `amountCents` in proportion to integer `weights` by largest remainder (Hamilton): each
 * share starts at floor(amount * weight / total), the leftover cents go one each to the largest
 * fractional remainders, ties in input order. Sums are exact and shares stay within one cent of
 * their exact quota. Equal weights give the equal split.
 */
export function distributeCentsByWeights(
	amountCents: number,
	weights: readonly number[],
): number[] {
	if (!Number.isInteger(amountCents) || amountCents < MIN_AMOUNT_CENTS) {
		throw new Error('amountCents must be a non-negative integer');
	}
	if (weights.length === 0) {
		throw new Error('debtorIds must not be empty');
	}
	if (weights.some((weight) => !Number.isInteger(weight) || weight < SHARE_WEIGHT_MIN)) {
		throw new Error('weights must be positive integers');
	}
	const total = weights.reduce((sum, weight) => sum + weight, 0);
	const quotas = weights.map((weight, index) => ({
		index,
		cents: Math.floor((amountCents * weight) / total),
		remainder: (amountCents * weight) % total,
	}));
	let leftover = amountCents - quotas.reduce((sum, quota) => sum + quota.cents, 0);
	const byRemainder = [...quotas].sort((a, b) => b.remainder - a.remainder || a.index - b.index);
	for (const quota of byRemainder) {
		if (leftover <= 0) break;
		quota.cents += 1;
		leftover -= 1;
	}
	return quotas.map((quota) => quota.cents);
}

export function distributeCentsEqually(
	amountCents: number,
	debtorIds: readonly string[],
): number[] {
	return distributeCentsByWeights(
		amountCents,
		debtorIds.map(() => SHARE_WEIGHT_MIN),
	);
}

/**
 * Rotate a debtor list by `offset` positions so the "+1 cent" recipient
 * cycles fairly across expenses. Caller passes a stable rotation seed (e.g.
 * `existingExpenseCount % debtors.length`) so two expenses with the same
 * debtor set never give the leftover cent to the same person.
 *
 * Returns a new array; the input is not mutated. Negative offsets are
 * normalized.
 */
function rotateDebtors<T>(debtors: readonly T[], offset: number): T[] {
	const n = debtors.length;
	if (n === 0) return [];
	const k = ((offset % n) + n) % n;
	return [...debtors.slice(k), ...debtors.slice(0, k)];
}

export function buildEqualSplits(
	amountCents: number,
	debtorIds: readonly string[],
	rotationOffset = 0,
): DebtorShare[] {
	const rotated = rotateDebtors(debtorIds, rotationOffset);
	const shares = distributeCentsEqually(amountCents, rotated);
	return rotated.map((id, idx) => ({
		debtorMemberId: id,
		// biome-ignore lint/style/noNonNullAssertion: index is in bounds by construction
		amountCents: shares[idx]!,
	}));
}

export interface ShareWeight {
	debtorMemberId: string;
	shares: number;
}

/**
 * A weighted split: `entries` rotated by `rotationOffset` (so the leftover cent cycles like in an
 * equal split) and allocated by `distributeCentsByWeights`. Each result keeps its weight, which
 * lets a recurring template re-split when its amount changes.
 */
export function buildShareSplits(
	amountCents: number,
	entries: readonly ShareWeight[],
	rotationOffset = 0,
): DebtorShare[] {
	const rotated = rotateDebtors(entries, rotationOffset);
	const cents = distributeCentsByWeights(
		amountCents,
		rotated.map((entry) => entry.shares),
	);
	return rotated.map((entry, idx) => ({
		debtorMemberId: entry.debtorMemberId,
		// biome-ignore lint/style/noNonNullAssertion: index is in bounds by construction
		amountCents: cents[idx]!,
		shares: entry.shares,
	}));
}

/** The plain cent shares: expenses persist amounts only, the weights belong to recurring templates. */
export function withoutShares(splits: readonly DebtorShare[]): DebtorShare[] {
	return splits.map(({ debtorMemberId, amountCents }) => ({ debtorMemberId, amountCents }));
}

/** Re-splits a template's shares for a new amount; null when any share lacks its weight. */
export function resplitByShares(
	splits: readonly DebtorShare[],
	amountCents: number,
): DebtorShare[] | null {
	if (splits.length === 0) return null;
	const entries: ShareWeight[] = [];
	for (const split of splits) {
		if (split.shares === undefined) return null;
		entries.push({ debtorMemberId: split.debtorMemberId, shares: split.shares });
	}
	return buildShareSplits(amountCents, entries);
}

/**
 * Server-side validation for a client-provided splits array.
 *
 * Catches everything zod can't express as a single rule:
 *   - duplicate debtor ids (would create double-debt rows)
 *   - splits whose sum doesn't equal the expense total (rounding leak)
 *   - non-finite / negative cents (defense in depth on top of zod)
 *
 * Returns a discriminated result so the caller can map each failure to a
 * specific HTTP error code with a clear message.
 */
type SplitValidationResult =
	| { ok: true; splits: DebtorShare[] }
	| {
			ok: false;
			reason: 'empty' | 'duplicate_debtor' | 'sum_mismatch' | 'invalid_amount' | 'shares_mismatch';
	  };

export function validateSplits(
	amountCents: number,
	splits: readonly DebtorShare[],
): SplitValidationResult {
	if (splits.length === 0) return { ok: false, reason: 'empty' };

	const seen = new Set<string>();
	let sum = 0;
	for (const split of splits) {
		if (!Number.isInteger(split.amountCents) || split.amountCents < MIN_AMOUNT_CENTS) {
			return { ok: false, reason: 'invalid_amount' };
		}
		if (seen.has(split.debtorMemberId)) {
			return { ok: false, reason: 'duplicate_debtor' };
		}
		seen.add(split.debtorMemberId);
		sum += split.amountCents;
	}

	if (sum !== amountCents) return { ok: false, reason: 'sum_mismatch' };
	if (!sharesMatchAmounts(amountCents, splits)) return { ok: false, reason: 'shares_mismatch' };
	return { ok: true, splits: splits.map((s) => ({ ...s })) };
}

/**
 * Whether the weights of a weighted split agree with its cents: every share must carry a weight
 * and the cents must be what `distributeCentsByWeights` books. Only a tie in the fractional
 * remainders leaves a choice (the rotation decides who gets the cent), so a share may differ from
 * the canonical one only where its remainder equals the cut-off remainder. A template that stored
 * cents and weights apart, or rounded against the weights, would show one split and book another.
 */
function sharesMatchAmounts(amountCents: number, splits: readonly DebtorShare[]): boolean {
	if (splits.every((split) => split.shares === undefined)) return true;
	const weights: number[] = [];
	for (const { shares } of splits) {
		if (shares === undefined || !Number.isInteger(shares) || shares < SHARE_WEIGHT_MIN)
			return false;
		weights.push(shares);
	}
	const total = weights.reduce((sum, weight) => sum + weight, 0);
	const quotas = weights.map((weight) => ({
		floor: Math.floor((amountCents * weight) / total),
		remainder: (amountCents * weight) % total,
	}));
	const leftover = amountCents - quotas.reduce((sum, quota) => sum + quota.floor, 0);
	// The cents beyond the floors go to the `leftover` largest remainders; `cutoff` is the smallest
	// remainder that still gets one. Above it a cent is due, below it none, at it either is fine.
	const cutoff =
		leftover > 0
			? (quotas.map((quota) => quota.remainder).sort((a, b) => b - a)[leftover - 1] ?? 0)
			: Number.POSITIVE_INFINITY;
	return splits.every((split, index) => {
		const quota = quotas[index];
		if (!quota) return false;
		const extra = split.amountCents - quota.floor;
		if (quota.remainder > cutoff) return extra === 1;
		if (quota.remainder < cutoff) return extra === 0;
		return extra === 0 || extra === 1;
	});
}

/**
 * Maps a failed `validateSplits` reason to its HTTP error code, so the
 * client can show a precise message instead of a generic "splits invalid".
 */
export function splitValidationErrorCode(
	reason: Extract<SplitValidationResult, { ok: false }>['reason'],
): 'splits_invalid' | 'splits_duplicate_debtor' | 'splits_sum_mismatch' {
	switch (reason) {
		case 'duplicate_debtor':
			return 'splits_duplicate_debtor';
		case 'sum_mismatch':
			return 'splits_sum_mismatch';
		case 'empty':
		case 'invalid_amount':
		case 'shares_mismatch':
			return 'splits_invalid';
	}
}

/**
 * The payer's own share is never a debt (computeBalances skips it), so every insert site
 * (manual, recurring, import) writes it as already settled; otherwise it stays open forever
 * with a settle button that changes no balance.
 */
export function settledAtForOwnShare(debtorMemberId: string, paidByMemberId: string): Date | null {
	return debtorMemberId === paidByMemberId ? new Date() : null;
}

type ShareAmount = { debtorMemberId: string; amountCents: number };

/**
 * Why a PATCH may not replace these splits: a share of a moved-out member must
 * stay as it is, and so must a share someone else already settled, because
 * money moved and changing or dropping it would reopen or erase that payment.
 */
export function splitChangeViolation(
	previous: ReadonlyArray<ShareAmount & { settledAt: Date | null }>,
	next: readonly ShareAmount[],
	activeDebtorIds: ReadonlySet<string>,
	paidByMemberId: string,
): 'member_not_in_wg' | 'expense_has_settled_shares' | null {
	const previousAmounts = new Map(
		previous.map((split) => [split.debtorMemberId, split.amountCents]),
	);
	const nextAmounts = new Map(next.map((split) => [split.debtorMemberId, split.amountCents]));
	const changedInactiveSplit =
		next.some(
			(split) =>
				!activeDebtorIds.has(split.debtorMemberId) &&
				previousAmounts.get(split.debtorMemberId) !== split.amountCents,
		) ||
		previous.some(
			(split) =>
				!activeDebtorIds.has(split.debtorMemberId) &&
				nextAmounts.get(split.debtorMemberId) !== split.amountCents,
		);
	if (changedInactiveSplit) return 'member_not_in_wg';
	const changedSettledShare = previous.some(
		(split) =>
			split.settledAt !== null &&
			split.debtorMemberId !== paidByMemberId &&
			nextAmounts.get(split.debtorMemberId) !== split.amountCents,
	);
	return changedSettledShare ? 'expense_has_settled_shares' : null;
}
