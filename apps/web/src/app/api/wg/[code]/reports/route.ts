import { randomUUID } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
	announcements,
	chores,
	db,
	expenses,
	shoppingItems,
	wgChatMessages,
	wgEvents,
	wgMembers,
} from '@/core/db';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { notFound, rateLimitResponse, serviceUnavailable } from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { mailAvailable } from '@/core/mail/availability';
import { renderReportMail } from '@/core/mail/report';
import { sendMailSafely } from '@/core/mail/send-mail';
import { checkRateLimit, reportLimiter } from '@/core/rate-limit';
import { SUPPORT_EMAIL } from '@/shared/lib/support-mailto';

const REASON_MAX = 500;

const postSchema = z.object({
	kind: z.enum(['member', 'expense', 'chore', 'shopping', 'announcement', 'message', 'event']),
	id: z.string().regex(UUID_PATTERN),
	reason: z.string().trim().min(1).max(REASON_MAX),
});

/** Where each kind lives and what members can read in it. */
const REPORTED = {
	member: { table: wgMembers, text: sql<string>`${wgMembers.name}` },
	expense: { table: expenses, text: sql<string>`${expenses.description}` },
	chore: { table: chores, text: sql<string>`concat_ws(' / ', ${chores.title}, ${chores.notes})` },
	shopping: {
		table: shoppingItems,
		text: sql<string>`concat_ws(' / ', ${shoppingItems.name}, ${shoppingItems.quantity})`,
	},
	announcement: { table: announcements, text: sql<string>`${announcements.content}` },
	message: {
		table: wgChatMessages,
		// Deleted in the meantime, the row still says who wrote it and when.
		text: sql<string>`coalesce(${wgChatMessages.body}, ${wgChatMessages.imageUrl}, '[deleted]')`,
	},
	event: {
		table: wgEvents,
		text: sql<string>`concat_ws(' / ', ${wgEvents.title}, ${wgEvents.location}, ${wgEvents.description})`,
	},
};

/**
 * A member reports a flatmate or an entry of the flat to the operator. The report is a mail to the
 * support address and is not stored, so the answer is only a success when that mail went out; every
 * request is a mail of its own, a second report of the same entry included.
 */
export const POST = withWgRoute('reports POST', async (req, { code }) => {
	const parsed = await parseBody(req, postSchema);
	if (!parsed.ok) return parsed.response;
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const limited = rateLimitResponse(
		await checkRateLimit(reportLimiter, `report:${auth.authUserId}`),
		'report_rate_limited',
		'report_rate_limited',
	);
	if (limited) return limited;

	const { kind, id, reason } = parsed.data;
	const { table, text } = REPORTED[kind];
	const [entry] = await db
		.select({ text })
		.from(table)
		.where(and(eq(table.id, id), eq(table.wgId, auth.wg.id)))
		.limit(1);
	if (!entry) return notFound('entry_not_found', 'entry_not_found');

	const unavailable = () => serviceUnavailable('report_unavailable', 'report_unavailable');
	if (!SUPPORT_EMAIL || !mailAvailable()) return unavailable();
	const memberId = auth.member.memberId;
	const result = await sendMailSafely({
		kind: 'report',
		dedupeKey: `report:${randomUUID()}`,
		to: SUPPORT_EMAIL,
		wgId: auth.wg.id,
		memberId,
		mail: renderReportMail({ wgId: auth.wg.id, memberId, kind, id, text: entry.text, reason }),
	});
	if (result !== 'sent' && result !== 'unconfirmed') return unavailable();
	return NextResponse.json({ reported: true }, { status: 201 });
});
