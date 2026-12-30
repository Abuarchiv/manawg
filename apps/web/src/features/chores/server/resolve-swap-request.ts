import 'server-only';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { announcements, db } from '@/core/db';
import type { DbTransaction } from '@/core/db/transaction';
import { logApiError } from '@/core/infra/observability';

/** Source path stored on a chore's swap request announcement. */
export function choreSwapPath(choreId: string): string {
	return `/chores?highlight=${encodeURIComponent(choreId)}`;
}

/** Matches a chore's swap request. */
export function choreSwapSourcePath(choreId: string) {
	return eq(announcements.sourcePath, choreSwapPath(choreId));
}

/** Closes the open swap request inside the caller's transaction; a failure aborts it. */
export async function closeChoreSwapRequest(
	executor: DbTransaction | typeof db,
	wgId: string,
	choreId: string,
	resolvedByMemberId: string,
): Promise<void> {
	const now = new Date();
	await executor
		.update(announcements)
		.set({ status: 'resolved', resolvedAt: now, resolvedByMemberId, updatedAt: now })
		.where(
			and(
				eq(announcements.wgId, wgId),
				eq(announcements.status, 'open'),
				eq(announcements.source, 'chore_swap'),
				choreSwapSourcePath(choreId),
			),
		);
}

/**
 * Opens the chore's latest swap request again when `resolvedByMemberId` gives the chore back to the
 * one who asked, inside the caller's transaction.
 */
export async function reopenChoreSwapRequest(
	tx: DbTransaction,
	wgId: string,
	choreId: string,
	authorMemberId: string,
	resolvedByMemberId: string,
): Promise<void> {
	const latest = tx
		.select({ id: announcements.id })
		.from(announcements)
		.where(
			and(
				eq(announcements.wgId, wgId),
				eq(announcements.status, 'resolved'),
				eq(announcements.source, 'chore_swap'),
				eq(announcements.authorMemberId, authorMemberId),
				eq(announcements.resolvedByMemberId, resolvedByMemberId),
				choreSwapSourcePath(choreId),
			),
		)
		.orderBy(desc(announcements.resolvedAt))
		.limit(1);
	await tx
		.update(announcements)
		.set({ status: 'open', resolvedAt: null, resolvedByMemberId: null, updatedAt: new Date() })
		.where(inArray(announcements.id, latest));
}

/**
 * Closes the open noticeboard swap request of a chore once the question is settled
 * (someone took it over or the chore is gone). Best-effort like the shopping
 * counterpart: a failed update must not fail the chore mutation itself.
 */
export async function resolveChoreSwapRequest(
	wgId: string,
	choreId: string,
	resolvedByMemberId: string,
): Promise<void> {
	try {
		await closeChoreSwapRequest(db, wgId, choreId, resolvedByMemberId);
	} catch (err) {
		logApiError('[chores] swap request resolve failed', err);
	}
}
