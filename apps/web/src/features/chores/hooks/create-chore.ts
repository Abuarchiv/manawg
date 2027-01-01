import { shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import type { NotificationWarning } from '@/core/notifications/notification-warning';
import { enqueueOfflineAction } from '@/core/offline/offline-client';
import { createQueuedChore } from '@/core/offline/offline-queue';
import { computeNextDueAt } from '@/features/chores/chore-recurrence';
import type { RecurrenceType, ScheduleMode } from '@/features/chores/components/chore-types';
import type { ChorePageContext } from './chore-page-context';

export interface NewChore {
	title: string;
	intervalDays: number;
	recurrenceType: RecurrenceType;
	scheduleMode: ScheduleMode;
	effort: number;
	notes: string;
	assignedMemberId: string | null;
	/** Without it the first due date is one interval from now. */
	nextDueAt?: string;
}

export type CreateChoreResult =
	| { kind: 'saved'; warning: NotificationWarning }
	| { kind: 'queued' }
	| { kind: 'queueBlocked'; release: boolean }
	| { kind: 'failed'; error: string; release: boolean };

/**
 * Creates one chore; without a connection it goes into the offline queue and into the plan.
 * `release` says whether a retry needs a new idempotency key.
 */
export async function createChore(
	ctx: ChorePageContext,
	{ notes, nextDueAt: firstDueAt, ...chore }: NewChore,
	idempotencyKey: string,
): Promise<CreateChoreResult> {
	const { wg, identity, encodedShareCode, updateChores, refreshCount } = ctx;
	const result = await apiFetch<{ chore: unknown; warning: NotificationWarning }>(
		`/api/wg/${encodedShareCode}/chores`,
		{
			method: 'POST',
			memberId: identity.memberId,
			headers: { 'Idempotency-Key': idempotencyKey },
			body: JSON.stringify({
				...chore,
				...(notes && { notes }),
				...(firstDueAt && { nextDueAt: firstDueAt }),
			}),
		},
	);
	if (result.ok) return { kind: 'saved', warning: result.data.warning };
	const release = shouldReleaseIdempotencyKey(result.status, result.error);
	if (result.status !== 0) return { kind: 'failed', error: result.error, release };

	// The replay posts the payload unchanged, so the due date is fixed here, at creation.
	const now = new Date();
	const nextDueAt =
		firstDueAt ??
		computeNextDueAt(now, chore.intervalDays, now, wg.timeZone, chore.recurrenceType).toISOString();
	const queued = createQueuedChore({
		wgId: wg.id,
		shareCode: wg.shareCode,
		memberId: identity.memberId,
		idempotencyKey,
		...chore,
		notes: notes || null,
		nextDueAt,
		...(!firstDueAt && { anchorAt: now.toISOString() }),
	});
	if ((await enqueueOfflineAction(queued)) === 0) return { kind: 'queueBlocked', release };
	refreshCount();
	updateChores((current) => [
		{
			id: queued.id,
			...chore,
			notes: notes || null,
			nextDueAt,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
		},
		...current,
	]);
	return { kind: 'queued' };
}
