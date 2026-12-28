import { and, asc, eq } from 'drizzle-orm';
import { pushSubscriptions, wgMembers } from './schema';
import { withTransaction } from './transaction';

/**
 * Stops push for a signed-out account: on one device in all its flats, or without `endpoint` on
 * every device it has, browsers included.
 */
export async function removeAccountDevices(authUserId: string, endpoint?: string): Promise<void> {
	await withTransaction(async (tx) => {
		// Same order as the other push writes: member rows before their subscriptions.
		const members = await tx
			.select({ id: wgMembers.id })
			.from(wgMembers)
			.where(eq(wgMembers.authUserId, authUserId))
			.orderBy(asc(wgMembers.id))
			.for('update');
		for (const { id } of members) {
			const removed = await tx
				.delete(pushSubscriptions)
				.where(
					and(
						eq(pushSubscriptions.memberId, id),
						endpoint === undefined ? undefined : eq(pushSubscriptions.endpoint, endpoint),
					),
				)
				.returning({ id: pushSubscriptions.id });
			if (removed.length === 0) continue;
			const [left] = await tx
				.select({ id: pushSubscriptions.id })
				.from(pushSubscriptions)
				.where(eq(pushSubscriptions.memberId, id))
				.limit(1);
			if (!left) await tx.update(wgMembers).set({ pushOptIn: false }).where(eq(wgMembers.id, id));
		}
	});
}
