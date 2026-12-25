import 'server-only';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { loadConfirmedEmails } from '@/core/auth/auth-user-emails';
import { db, wgMembers } from '@/core/db';
import { logApiError } from '@/core/infra/observability';
import { resolveLocale } from '@/shared/i18n/locale';
import { mailAvailable } from './availability';
import { sendMailSafely } from './send-mail';
import { renderSecondMemberMail } from './templates';
import { unsubscribeUrl } from './unsubscribe';

/**
 * Tells the first person of a WG that the second one moved in, when push cannot: with exactly two
 * active members the other one is the person who invited, or the only one left to tell. At most
 * once per WG (dedupe key `second_member:<wgId>`), under the onboarding mail opt-out. Never throws.
 */
export async function sendSecondMemberMail(input: {
	wg: { id: string; name: string; shareCode: string };
	joinerId: string;
	joinerName: string;
}): Promise<void> {
	if (!mailAvailable()) return;
	try {
		const members = await db
			.select({
				id: wgMembers.id,
				authUserId: wgMembers.authUserId,
				locale: wgMembers.locale,
				wantsMail: wgMembers.notifyOnboardingEmail,
				// Spelled out: inside the subquery an unqualified `id` would be the subscription's.
				hasPush: sql<boolean>`wg_members.push_opt_in and exists (select 1 from push_subscriptions s where s.member_id = wg_members.id)`,
				leaving: sql<boolean>`exists (select 1 from account_deletions d where d.auth_user_id = wg_members.auth_user_id)`,
			})
			.from(wgMembers)
			.where(and(eq(wgMembers.wgId, input.wg.id), isNull(wgMembers.deactivatedAt)));
		if (members.length !== 2) return;
		const other = members.find((member) => member.id !== input.joinerId);
		if (!other?.authUserId || !other.wantsMail || other.hasPush || other.leaving) return;
		const { emails } = await loadConfirmedEmails([other.authUserId]);
		const to = emails.get(other.authUserId);
		if (!to) return;
		const unsubscribe = unsubscribeUrl(other.id, 'onboarding');
		await sendMailSafely({
			kind: 'second_member',
			dedupeKey: `second_member:${input.wg.id}`,
			to,
			wgId: input.wg.id,
			memberId: other.id,
			unsubscribeUrl: unsubscribe,
			mail: renderSecondMemberMail({
				name: input.joinerName,
				wgName: input.wg.name,
				shareCode: input.wg.shareCode,
				unsubscribeUrl: unsubscribe,
				locale: resolveLocale({ cookie: other.locale }),
			}),
		});
	} catch (err) {
		logApiError('[mail] second member mail failed', err);
	}
}
