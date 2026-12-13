import { createIdempotencyKey, shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { parseTimestamp } from '@/core/utils/time';
import type { ChoreOccurrence } from '@/features/chores/chore-completion';
import type { Chore } from '@/features/chores/components/chore-types';

export type ChoreSkipOutcome =
	| { kind: 'skipped'; next: (Partial<Chore> & { id: string; nextDueAt: string }) | null }
	| { kind: 'key_unavailable' }
	| { kind: 'not_found' }
	| { kind: 'occurrence_changed' }
	| { kind: 'failed'; error: string; status: number };

/**
 * Skips the current round of one chore occurrence: the due date moves on and the chore rotates,
 * without a completion. Online only, like the other plan actions: a retry of the same occurrence
 * reuses its idempotency key, so a lost answer cannot skip two rounds.
 */
export async function submitChoreSkip(
	ctx: { shareCode: string; memberId: string; keys: Map<string, string> },
	chore: ChoreOccurrence,
): Promise<ChoreSkipOutcome> {
	const requestKey = `${chore.id}:${chore.nextDueAt}`;
	const idempotencyKey = ctx.keys.get(requestKey) ?? createIdempotencyKey();
	if (!idempotencyKey) return { kind: 'key_unavailable' };
	ctx.keys.set(requestKey, idempotencyKey);

	const result = await apiFetch<{ chore?: Partial<Chore> & { id: string; nextDueAt: string } }>(
		`/api/wg/${encodeURIComponent(ctx.shareCode)}/chores/${encodeURIComponent(chore.id)}/skip`,
		{
			method: 'POST',
			memberId: ctx.memberId,
			headers: { 'Idempotency-Key': idempotencyKey },
			body: JSON.stringify({
				expectedNextDueAt: chore.nextDueAt,
				expectedAssignedMemberId: chore.assignedMemberId,
			}),
		},
	);
	if (result.ok) {
		ctx.keys.delete(requestKey);
		const next = result.data.chore;
		const confirmed = next?.id === chore.id && parseTimestamp(next.nextDueAt) !== null;
		return { kind: 'skipped', next: confirmed && next ? next : null };
	}
	if (shouldReleaseIdempotencyKey(result.status, result.error)) ctx.keys.delete(requestKey);
	if (result.status === 404 && result.error === 'chore_not_found') return { kind: 'not_found' };
	if (result.status === 409 && result.error === 'chore_occurrence_changed') {
		return { kind: 'occurrence_changed' };
	}
	return { kind: 'failed', error: result.error, status: result.status };
}
