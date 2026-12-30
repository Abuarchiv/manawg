import { and, count, eq, isNull, ne } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditEvent } from '@/core/audit';
import { db, mailLog, pushSubscriptions, wgInvites, wgMembers } from '@/core/db';
import { lockActiveAccountMember } from '@/core/db/account-deletion';
import { releaseMemberChores } from '@/core/db/member-departure';
import { availableMemberName, releaseMemberName } from '@/core/db/member-names';
import { isWgAdmin } from '@/core/guards/admin';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import {
	badRequest,
	conflict,
	forbidden,
	notFound,
	rateLimitResponse,
	unauthorized,
} from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { logApiError } from '@/core/infra/observability';
import { mailAvailable } from '@/core/mail/availability';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';
import { withExpensePaymentLock } from '@/features/expenses/server/expense-payments';
import { loadMemberOpenBalances } from '@/features/expenses/server/member-open-balances';
import { sendMoveOutMail } from '@/features/expenses/server/move-out-mail';
import { resolveMoveOutRecipient } from '@/features/expenses/server/move-out-recipient';
import { MAX_MEMBERS_PER_WG, MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { isUniqueMemberNameViolation } from '../unique-name-violation';

/**
 * GET returns the member plus their open balances, so the "Auszug" (move-out)
 * confirmation can warn about money that would be left hanging. This does not
 * block anything; the decision is to allow the move-out and merely surface it.
 */
export const GET = withWgRoute<{ id: string }>('members/[id] GET', async (req, { code, id }) => {
	if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wgId = auth.wg.id;

	const [target] = await db
		.select({
			id: wgMembers.id,
			name: wgMembers.name,
			deactivatedAt: wgMembers.deactivatedAt,
			authUserId: wgMembers.authUserId,
			notifyStatementEmail: wgMembers.notifyStatementEmail,
		})
		.from(wgMembers)
		.where(and(eq(wgMembers.id, id), eq(wgMembers.wgId, wgId)))
		.limit(1);
	if (!target) return notFound('member_not_found');

	const openBalances = await loadMemberOpenBalances(wgId, id);

	return NextResponse.json({
		member: {
			id: target.id,
			name: target.name,
			active: target.deactivatedAt === null,
		},
		openBalances,
		finalMail: await willSendMoveOutMail(wgId, auth.member.memberId, target),
	});
});

/**
 * Whether moving out would send the member a final overview by mail, judged by the same
 * deliverability check as the sender (confirmed address, instance allowlist). Only the member
 * and the admin see the dialog, so the account lookup runs after that check and nobody else
 * learns about a flatmate's account or mail preference. A leaver who already got the one-off
 * mail (a second move-out) gets none, and so does one whose earlier attempt has no recorded
 * outcome yet: only a failed attempt is certain to be retried.
 */
async function willSendMoveOutMail(
	wgId: string,
	callerId: string,
	target: { id: string; authUserId: string | null; notifyStatementEmail: boolean },
): Promise<boolean> {
	if (callerId !== target.id && !(await isWgAdmin(wgId, callerId))) return false;
	if (!mailAvailable() || target.authUserId === null || !target.notifyStatementEmail) return false;
	try {
		if (!(await resolveMoveOutRecipient(target.authUserId))) return false;
	} catch (err) {
		logApiError('[mail] move-out recipient lookup failed', err);
		return false;
	}
	const [sent] = await db
		.select({ id: mailLog.id })
		.from(mailLog)
		.where(and(eq(mailLog.dedupeKey, `move-out:${target.id}`), ne(mailLog.status, 'failed')))
		.limit(1);
	return !sent;
}

const patchSchema = z
	.object({
		active: z.boolean().optional(),
		name: z.string().trim().min(1).max(MEMBER_NAME_MAX_LENGTH).optional(),
		// The name the form was opened on; a different current name means someone renamed meanwhile.
		expectedName: z.string().trim().min(1).max(MEMBER_NAME_MAX_LENGTH).optional(),
	})
	.strict()
	.refine((value) => value.active !== undefined || value.name !== undefined);

/**
 * PATCH toggles a member between active and deactivated ("Auszug"). Deactivation
 * is a reversible soft-delete: it sets `deactivated_at` so the member drops out
 * of every active roster while all their history and balances stay intact.
 * `{ active: true }` clears the timestamp and brings them back (while the WG has
 * room). `{ name }` renames the member; the member themselves or an admin (active members only) may do that.
 * A moved-out member's name is freed for a new one; on return a taken name becomes a numbered one.
 */
export const PATCH = withWgRoute<{ id: string }>(
	'members/[id] PATCH',
	async (req, { code, id }) => {
		if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
		const parsed = await parseBody(req, patchSchema, {
			invalid: 'active_invalid',
		});
		if (!parsed.ok) return parsed.response;
		const { active, name, expectedName } = parsed.data;
		const auth = await requireWgMember(req, code);
		if (!auth.ok) return auth.response;
		const wgId = auth.wg.id;
		const limited = rateLimitResponse(
			await checkRateLimit(wgWriteLimiter, `member-update:${wgId}:${auth.member.memberId}`),
		);
		if (limited) return limited;

		const result = await withExpensePaymentLock(wgId, async (tx) => {
			// Also locks the WG row, the same lock a join takes, so a rename and a join cannot race.
			const actor = await lockActiveAccountMember(tx, wgId, auth.member.memberId, auth.authUserId);
			if (!actor) return { ok: false as const, response: unauthorized('member_deactivated') };
			const [target] = await tx
				.select({
					id: wgMembers.id,
					name: wgMembers.name,
					role: wgMembers.role,
					deactivatedAt: wgMembers.deactivatedAt,
				})
				.from(wgMembers)
				.where(and(eq(wgMembers.id, id), eq(wgMembers.wgId, wgId)))
				.for('update');
			if (!target) return { ok: false as const, response: notFound('member_not_found') };

			const isOwner = actor.id === target.id;
			const isAdmin = actor.role === 'admin';
			if (active !== undefined && !isOwner && !isAdmin) {
				return { ok: false as const, response: forbidden('not_owner', 'not_owner') };
			}
			if (name !== undefined && !isOwner && !isAdmin) {
				return { ok: false as const, response: forbidden('not_owner', 'not_owner') };
			}
			// An admin renames active members only; a moved-out member keeps the name they left under.
			if (name !== undefined && target.deactivatedAt) {
				return {
					ok: false as const,
					response: conflict('member_deactivated', 'member_deactivated'),
				};
			}
			if (name !== undefined && expectedName !== undefined && target.name !== expectedName) {
				return { ok: false as const, response: conflict('name_changed', 'name_changed') };
			}
			if (active === false && target.role === 'admin') {
				return { ok: false as const, response: forbidden('admin_required', 'admin_required') };
			}

			let returnName: string | null = null;
			const activeChanged = active !== undefined && active !== (target.deactivatedAt === null);
			const nameChanged = name !== undefined && name !== target.name;
			if (!activeChanged && !nameChanged) {
				return {
					ok: true as const,
					changedActive: false,
					renamedFrom: null,
					renamedByOther: false,
					member: target,
				};
			}
			if (nameChanged && !(await releaseMemberName(tx, wgId, name, id))) {
				return { ok: false as const, response: conflict('name_taken', 'name_taken') };
			}
			if (active === true && activeChanged) {
				const [activeCount] = await tx
					.select({ active: count() })
					.from(wgMembers)
					.where(and(eq(wgMembers.wgId, wgId), isNull(wgMembers.deactivatedAt)));
				if ((activeCount?.active ?? 0) >= MAX_MEMBERS_PER_WG) {
					return {
						ok: false as const,
						response: conflict('member_limit_reached', 'member_limit_reached'),
					};
				}
				// Someone may have taken the name meanwhile; this member then returns under a numbered one.
				if (!nameChanged && !(await releaseMemberName(tx, wgId, target.name, id))) {
					returnName = await availableMemberName(tx, wgId, target.name);
				}
			}

			const updateValues = {
				...(activeChanged ? { deactivatedAt: active ? null : new Date() } : {}),
				// A moved-out member keeps no push opt-in, same as account deletion.
				...(activeChanged && !active ? { pushOptIn: false } : {}),
				...(nameChanged ? { name } : {}),
				...(returnName ? { name: returnName } : {}),
			};
			let updated: Pick<typeof wgMembers.$inferSelect, 'id' | 'name' | 'deactivatedAt'> | undefined;
			try {
				// A savepoint keeps the transaction usable when the unique index catches a race.
				[updated] = await tx.transaction((savepoint) =>
					savepoint
						.update(wgMembers)
						.set(updateValues)
						.where(and(eq(wgMembers.id, id), eq(wgMembers.wgId, wgId)))
						.returning({
							id: wgMembers.id,
							name: wgMembers.name,
							deactivatedAt: wgMembers.deactivatedAt,
						}),
				);
			} catch (updateErr) {
				if (isUniqueMemberNameViolation(updateErr)) {
					return { ok: false as const, response: conflict('name_taken', 'name_taken') };
				}
				throw updateErr;
			}
			if (!updated) return { ok: false as const, response: notFound('member_not_found') };
			// A moved-out member must not keep receiving pushes, and their browser
			// endpoint has to be free for the next WG on the same device.
			if (active === false) {
				await tx.delete(pushSubscriptions).where(eq(pushSubscriptions.memberId, id));
				await releaseMemberChores(tx, wgId, id);
				// Whoever was moved out could come back through their own link with a second account.
				// Leaving by oneself keeps it: it may be with the person who takes the room.
				if (!isOwner) {
					await tx
						.update(wgInvites)
						.set({ revokedAt: new Date() })
						.where(
							and(
								eq(wgInvites.wgId, wgId),
								eq(wgInvites.createdByMemberId, id),
								isNull(wgInvites.revokedAt),
							),
						);
				}
			}
			return {
				ok: true as const,
				changedActive: activeChanged,
				renamedFrom: nameChanged ? target.name : null,
				renamedByOther: !isOwner,
				member: updated,
			};
		});
		if (!result.ok) return result.response;
		if (result.changedActive) {
			await recordAuditEvent({
				wgId,
				memberId: auth.member.memberId,
				eventType: active ? 'member.reactivated' : 'member.deactivated',
				entityType: 'member',
				entityId: result.member.id,
				actorName: auth.member.name,
				metadata: { name: result.member.name },
			});
			if (active === false) {
				await sendMoveOutMail({
					wgId,
					wgName: auth.wg.name,
					memberId: result.member.id,
				});
			}
		}
		if (result.renamedFrom !== null) {
			await recordAuditEvent({
				wgId,
				memberId: auth.member.memberId,
				eventType: 'member.renamed',
				entityType: 'member',
				entityId: result.member.id,
				// A self-rename starts with the current name: the feed resolves the actor to it and
				// strips that prefix.
				actorName: result.renamedByOther ? auth.member.name : result.member.name,
				metadata: {
					before: result.renamedFrom,
					after: result.member.name,
					byOther: result.renamedByOther,
				},
			});
		}
		return NextResponse.json({
			member: {
				id: result.member.id,
				name: result.member.name,
				active: result.member.deactivatedAt === null,
			},
		});
	},
);
