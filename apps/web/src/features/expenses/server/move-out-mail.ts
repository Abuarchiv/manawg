import 'server-only';
import { and, eq, isNotNull } from 'drizzle-orm';
import { loadConfirmedEmails } from '@/core/auth/auth-user-emails';
import { db, wgMembers } from '@/core/db';
import { logApiError } from '@/core/infra/observability';
import { mailAvailable } from '@/core/mail/availability';
import { sendMailSafely } from '@/core/mail/send-mail';
import { renderMoveOutMail } from '@/core/mail/templates';
import { unsubscribeUrl } from '@/core/mail/unsubscribe';
import { resolveLocale } from '@/shared/i18n/locale';
import { loadMemberOpenBalances } from './member-open-balances';

/**
 * Sends the one final overview a member gets after moving out: who they owe and who owes them.
 * Only to a confirmed account address, only when the member keeps statement mails on, and at
 * most once per membership (dedupe key `move-out:<memberId>`), so a return and a second
 * move-out do not mail again. Silent no-op without a configured mail transport; never throws.
 */
export async function sendMoveOutMail(input: {
	wgId: string;
	wgName: string;
	memberId: string;
}): Promise<void> {
	if (!mailAvailable()) return;
	try {
		const [member] = await db
			.select({
				authUserId: wgMembers.authUserId,
				name: wgMembers.name,
				locale: wgMembers.locale,
				notify: wgMembers.notifyStatementEmail,
			})
			.from(wgMembers)
			.where(
				and(
					eq(wgMembers.id, input.memberId),
					eq(wgMembers.wgId, input.wgId),
					isNotNull(wgMembers.deactivatedAt),
				),
			);
		if (!member?.authUserId || !member.notify) return;
		const { emails } = await loadConfirmedEmails([member.authUserId]);
		const to = emails.get(member.authUserId);
		if (!to) return;
		const url = unsubscribeUrl(input.memberId);
		await sendMailSafely({
			kind: 'move_out',
			dedupeKey: `move-out:${input.memberId}`,
			to,
			wgId: input.wgId,
			memberId: input.memberId,
			unsubscribeUrl: url,
			mail: renderMoveOutMail({
				wgName: input.wgName,
				balances: await loadMemberOpenBalances(input.wgId, input.memberId),
				unsubscribeUrl: url,
				locale: resolveLocale({ cookie: member.locale }),
			}),
		});
	} catch (err) {
		logApiError('[mail] move-out mail failed', err);
	}
}
