import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { SHARE_WEIGHT_MAX } from '@/features/expenses/share-weights';
import {
	buildEqualSplits,
	buildShareSplits,
	type DebtorShare,
	distributeCentsEqually,
	type ShareWeight,
} from '@/features/expenses/split-math';
import type { Locale } from '@/shared/i18n/locale';

/**
 * Turns the expense form's state into the splits array the API expects.
 *
 * The counterpart to `split-math.ts`: that module owns the arithmetic, this
 * one owns the step before it — reading euro strings out of the form, deciding
 * who takes part, and reporting why an input cannot become a valid split.
 */

export interface SplitMemberLike {
	id: string;
	active?: boolean;
}

/**
 * `shares` splits by small integer weights per member. The form keeps those weights as strings in
 * the same per-member map as the manual euro amounts, so the two modes share one draft shape.
 */
export type SplitMode = 'equal' | 'manual' | 'shares';

export type SplitInputResult =
	| { ok: true; splits: DebtorShare[] }
	| {
			ok: false;
			reason:
				| 'invalid_share'
				| 'invalid_weight'
				| 'splits_empty'
				| 'splits_mismatch'
				| 'no_members';
	  };

interface BuildSplitsInput {
	splitMode: SplitMode;
	/** Every member of the WG, moved-out ones included. */
	members: readonly SplitMemberLike[];
	/** Raw euro strings keyed by member id, as typed into the manual rows. */
	manualSplits: Record<string, string>;
	amountCents: number;
	/**
	 * Cycles which debtor receives the leftover cent on uneven equal splits.
	 * The page passes its current expense count.
	 */
	rotationOffset: number;
	/**
	 * Ids of the members an equal split is shared between; null or omitted means every active
	 * member. Ids of moved-out members are ignored.
	 */
	participantIds?: readonly string[] | null | undefined;
	/** Language of the typed amounts; German when omitted. */
	locale?: Locale | undefined;
	/**
	 * The saved splits of the expense being edited. When the amount and the
	 * set of debtors are unchanged, an equal split resends these per-member
	 * amounts instead of re-rotating the leftover cent: moving that cent to
	 * another member would change their share and reopen it if it was
	 * already settled.
	 */
	previousSplits?: readonly DebtorShare[] | undefined;
}

/**
 * The members an equal split is shared between, when `splits` is an equal split of `amountCents`
 * among active members (all of them or a subset); null otherwise.
 */
export function equalSplitParticipants(
	amountCents: number,
	splits: readonly DebtorShare[],
	members: readonly SplitMemberLike[],
): string[] | null {
	if (splits.length === 0) return null;
	const activeIds = new Set(members.filter((m) => m.active !== false).map((m) => m.id));
	const ids = splits.map((split) => split.debtorMemberId);
	if (new Set(ids).size !== ids.length || ids.some((id) => !activeIds.has(id))) return null;
	const byAmount = (a: number, b: number) => a - b;
	const expected = distributeCentsEqually(amountCents, ids).sort(byAmount);
	const actual = splits.map((split) => split.amountCents).sort(byAmount);
	return actual.every((cents, index) => cents === expected[index]) ? ids : null;
}

export interface ChangedSettledShare {
	debtorMemberId: string;
	previousCents: number;
	/** Null when the share is removed by the edit. */
	nextCents: number | null;
}

/**
 * Shares already marked as paid that an edit would change or drop. The server refuses such a
 * save, so the form reports them up front. The payer's own share never counts, it is settled by
 * definition.
 */
export function settledSharesChangedByEdit(
	previousSplits: ReadonlyArray<DebtorShare & { settledAt: string | null }>,
	nextSplits: readonly DebtorShare[],
	paidByMemberId: string,
): ChangedSettledShare[] {
	const nextById = new Map(nextSplits.map((split) => [split.debtorMemberId, split.amountCents]));
	return previousSplits.flatMap((split) => {
		if (split.settledAt === null || split.debtorMemberId === paidByMemberId) return [];
		const nextCents = nextById.get(split.debtorMemberId) ?? null;
		return nextCents === split.amountCents
			? []
			: [{ debtorMemberId: split.debtorMemberId, previousCents: split.amountCents, nextCents }];
	});
}

export function buildSplitsFromForm(input: BuildSplitsInput): SplitInputResult {
	const { splitMode, members, manualSplits, amountCents, rotationOffset, previousSplits } = input;

	if (splitMode === 'equal') {
		const chosen = input.participantIds ? new Set(input.participantIds) : null;
		const activeIds = members
			.filter((m) => m.active && (!chosen || chosen.has(m.id)))
			.map((m) => m.id);
		if (activeIds.length === 0) return { ok: false, reason: 'no_members' };
		const kept = keepPreviousEqualSplits(amountCents, activeIds, previousSplits);
		if (kept) return { ok: true, splits: kept };
		return { ok: true, splits: buildEqualSplits(amountCents, activeIds, rotationOffset) };
	}

	if (splitMode === 'shares') {
		const weights = readShareWeights(members, manualSplits);
		if (weights === null || weights.length === 0) return { ok: false, reason: 'invalid_weight' };
		return { ok: true, splits: buildShareSplits(amountCents, weights, rotationOffset) };
	}

	// Manual mode reads every member, not just active ones: editing an old
	// expense must keep the share of someone who has since moved out.
	const splits: DebtorShare[] = [];
	let sum = 0;
	for (const member of members) {
		const raw = manualSplits[member.id] ?? '';
		if (raw.trim().length === 0) continue;
		const value = parseEuroAmount(raw, input.locale);
		if (value === null) return { ok: false, reason: 'invalid_share' };
		const cents = eurosToCents(value);
		splits.push({ debtorMemberId: member.id, amountCents: cents });
		sum += cents;
	}

	if (splits.length === 0) return { ok: false, reason: 'splits_empty' };
	if (sum !== amountCents) return { ok: false, reason: 'splits_mismatch' };
	return { ok: true, splits };
}

/**
 * A share weight typed into the form: 1 to 9, or empty/0 for "not involved" (returned as 0).
 * Null when the text is anything else.
 */
export function parseShareWeight(raw: string | undefined): number | null {
	const value = raw?.trim() ?? '';
	if (value.length === 0) return 0;
	if (!/^\d+$/.test(value)) return null;
	const weight = Number(value);
	return weight <= SHARE_WEIGHT_MAX ? weight : null;
}

/** Starting weights when switching to a split by shares: 1 for each chosen (default every active) member. */
export function defaultShareWeights(
	members: readonly SplitMemberLike[],
	participantIds?: readonly string[] | null,
): Record<string, string> {
	const chosen = participantIds ? new Set(participantIds) : null;
	return Object.fromEntries(
		members.filter((m) => m.active && (!chosen || chosen.has(m.id))).map((m) => [m.id, '1']),
	);
}

/** The form inputs of a template saved as a split by shares; null when it has no weights. */
export function templateShareInputs(
	splits: ReadonlyArray<{ debtorMemberId: string; shares?: number | undefined }>,
): Record<string, string> | null {
	if (splits.length === 0 || splits.some((split) => split.shares === undefined)) return null;
	return Object.fromEntries(splits.map((split) => [split.debtorMemberId, String(split.shares)]));
}

/** The weights of the active members who take part; null when one of them is unreadable. */
function readShareWeights(
	members: readonly SplitMemberLike[],
	raw: Record<string, string>,
): ShareWeight[] | null {
	const weights: ShareWeight[] = [];
	for (const member of members) {
		if (!member.active) continue;
		const shares = parseShareWeight(raw[member.id]);
		if (shares === null) return null;
		if (shares > 0) weights.push({ debtorMemberId: member.id, shares });
	}
	return weights;
}

function keepPreviousEqualSplits(
	amountCents: number,
	activeIds: readonly string[],
	previousSplits: readonly DebtorShare[] | undefined,
): DebtorShare[] | null {
	if (!previousSplits || previousSplits.length !== activeIds.length) return null;
	const previousById = new Map(
		previousSplits.map((split) => [split.debtorMemberId, split.amountCents]),
	);
	if (previousById.size !== activeIds.length) return null;
	let sum = 0;
	const splits: DebtorShare[] = [];
	for (const id of activeIds) {
		const cents = previousById.get(id);
		if (cents === undefined) return null;
		splits.push({ debtorMemberId: id, amountCents: cents });
		sum += cents;
	}
	if (sum !== amountCents) return null;
	// Only reuse a split that still is an equal split of this amount.
	const byAmount = (a: number, b: number) => a - b;
	const expected = distributeCentsEqually(amountCents, activeIds).sort(byAmount);
	const actual = splits.map((split) => split.amountCents).sort(byAmount);
	return actual.every((cents, index) => cents === expected[index]) ? splits : null;
}

/**
 * Who to offer in the payer select.
 *
 * A member who moved out drops out of every picker, but the currently selected
 * payer is added back when they are one — otherwise the select would show no
 * option matching its own value. That happens when editing an old expense, or
 * on a moved-out device that still has write access.
 */
export function payerOptions<T extends SplitMemberLike>(
	members: readonly T[],
	selectedPayerId: string,
): T[] {
	const active = members.filter((m) => m.active);
	if (active.some((m) => m.id === selectedPayerId)) return active;
	return [...active, ...members.filter((m) => m.id === selectedPayerId)];
}

/**
 * Who to offer as split rows: active members, plus any moved-out member who
 * still carries an amount in the form being edited.
 */
export function splitCandidates<T extends SplitMemberLike>(
	members: readonly T[],
	splitMode: SplitMode,
	manualSplits: Record<string, string>,
): T[] {
	if (splitMode !== 'manual') return members.filter((m) => m.active);
	return members.filter((m) => m.active || (manualSplits[m.id] ?? '').trim().length > 0);
}

/**
 * Who "Rest aufteilen" may assign cents to: active members only, in every
 * form mode. A moved-out member keeps a historical share they already carry,
 * but must never receive new cents — the API rejects that with
 * `member_not_in_wg`.
 */
export function remainderCandidates<T extends SplitMemberLike>(members: readonly T[]): T[] {
	return members.filter((m) => m.active);
}

/** Stable form of the per-member split inputs (amounts or weights) for request fingerprints. */
export function manualSplitsFingerprint(
	splitMode: SplitMode,
	manualSplits: Record<string, string>,
): Array<[string, string]> | null {
	return splitMode !== 'equal'
		? Object.entries(manualSplits).sort(([left], [right]) => left.localeCompare(right))
		: null;
}

/** Only an unreadable share is a problem in itself; a wrong sum concerns no single field. */
export function isUnreadableShare(raw: string | undefined, locale: Locale): boolean {
	const value = raw?.trim() ?? '';
	if (value.length === 0) return false;
	const parsed = parseEuroAmount(value, locale);
	return parsed === null;
}

/** Whether a typed weight is unreadable; an empty field just means "not involved". */
export function isUnreadableWeight(raw: string | undefined): boolean {
	return parseShareWeight(raw) === null;
}
