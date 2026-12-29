import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { moveWgToTimeZone } from '@/composition/move-time-zone';
import { recordAuditEvent } from '@/core/audit';
import { db, wgMembers, wgs } from '@/core/db';
import { lockActiveAccountMember } from '@/core/db/account-deletion';
import { deleteWgCascade } from '@/core/db/delete-wg';
import { withTransaction } from '@/core/db/transaction';
import { requireWgAdmin } from '@/core/guards/require-wg-admin';
import { requireWgMembership } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { forbidden, notFound } from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { currencySchema } from '@/core/validators/currency';
import { timeZoneSchema } from '@/core/validators/time-zone-schema';
import { withExpensePaymentLock } from '@/features/expenses/server/expense-payments';
import { WG_NAME_MAX_LENGTH } from '@/shared/lib/limits';

const WG_NAME_MIN = 1;

const patchWgSchema = z
	.object({
		name: z.string().trim().min(WG_NAME_MIN).max(WG_NAME_MAX_LENGTH).optional(),
		currency: currencySchema.optional(),
		timeZone: timeZoneSchema.optional(),
	})
	.refine((body) => Object.values(body).some((value) => value !== undefined));

export const GET = withWgRoute('api/wg/[code] GET', async (req, { code }) => {
	const auth = await requireWgMembership(req, code, 'api/wg/[code] GET');
	if (!auth.ok) return auth.response;
	const { wg } = auth;

	const members = await db
		.select({ id: wgMembers.id, name: wgMembers.name, color: wgMembers.color })
		.from(wgMembers)
		.where(eq(wgMembers.wgId, wg.id));
	return NextResponse.json({
		wg,
		members,
		currentMember: {
			memberId: auth.member.memberId,
			name: auth.member.name,
			authUserId: auth.authUserId,
		},
	});
});

export const PATCH = withWgRoute('api/wg/[code] PATCH', async (req, { code }) => {
	const parsed = await parseBody(req, patchWgSchema, {
		fieldErrors: { currency: 'currency_invalid', timeZone: 'time_zone_invalid' },
		invalid: 'wg_update_invalid',
	});
	if (!parsed.ok) return parsed.response;
	const { name, currency, timeZone } = parsed.data;
	const admin = await requireWgAdmin(req, code, 'wg-settings');
	if (!admin.ok) return admin.response;
	const { wg, member } = admin;
	const result = await withTransaction(async (tx) => {
		// A new time zone waits for chores and events, whose own writes add rows to the flat.
		const actor = await lockActiveAccountMember(
			tx,
			wg.id,
			member.memberId,
			admin.authUserId,
			'no key update',
		);
		if (actor?.role !== 'admin') {
			return { ok: false as const, response: forbidden('not_admin', 'not_admin') };
		}
		const [currentWg] = await tx
			.select({ name: wgs.name, currency: wgs.currency, timeZone: wgs.timeZone })
			.from(wgs)
			.where(eq(wgs.id, wg.id))
			.for('no key update');
		if (!currentWg) return { ok: false as const, response: notFound('wg_not_found') };
		const [updated] = await tx
			.update(wgs)
			.set({
				...(name !== undefined && { name }),
				...(currency !== undefined && { currency }),
				...(timeZone !== undefined && { timeZone }),
				updatedAt: new Date(),
			})
			.where(eq(wgs.id, wg.id))
			.returning();
		if (!updated) return { ok: false as const, response: notFound('wg_not_found') };
		if (updated.timeZone !== currentWg.timeZone) {
			await moveWgToTimeZone(tx, wg.id, currentWg.timeZone, updated.timeZone);
		}
		return { ok: true as const, currentWg, updated };
	});
	if (!result.ok) return result.response;
	await recordAuditEvent({
		wgId: wg.id,
		memberId: member.memberId,
		eventType: 'wg.updated',
		entityType: 'wg',
		entityId: wg.id,
		actorName: member.name,
		metadata: {
			nameBefore: result.currentWg.name,
			nameAfter: result.updated.name,
			...(result.currentWg.currency !== result.updated.currency && {
				currencyBefore: result.currentWg.currency,
				currencyAfter: result.updated.currency,
			}),
			...(result.currentWg.timeZone !== result.updated.timeZone && {
				timeZoneBefore: result.currentWg.timeZone,
				timeZoneAfter: result.updated.timeZone,
			}),
		},
	});
	return NextResponse.json({ wg: result.updated });
});

export const DELETE = withWgRoute('api/wg/[code] DELETE', async (req, { code }) => {
	const admin = await requireWgAdmin(req, code, 'wg-settings');
	if (!admin.ok) return admin.response;
	const { wg, member } = admin;
	const result = await withExpensePaymentLock(wg.id, async (tx) => {
		const actor = await lockActiveAccountMember(tx, wg.id, member.memberId, admin.authUserId);
		if (actor?.role !== 'admin') {
			return { ok: false as const, reason: 'not_admin' as const };
		}
		return { ok: true as const, deleted: await deleteWgCascade(tx, wg.id) };
	});
	if (!result.ok) return forbidden('not_admin', 'not_admin');
	if (!result.deleted) return notFound('wg_not_found');
	return NextResponse.json({ deleted: true });
});
