import 'server-only';
import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { recordAuditEvent } from '@/core/audit';
import { loadConfirmedEmails } from '@/core/auth/auth-user-emails';
import { db, wgMembers, wgs } from '@/core/db';
import { currentSoloInvite } from '@/core/db/wg-invites';
import { invitePath } from '@/core/utils/invite-token';
import { MS_PER_DAY } from '@/core/utils/time';
import { type Locale, resolveLocale } from '@/shared/i18n/locale';
import { APP_ORIGIN, type RenderedMail } from './brand-mail';
import { sendMailSafely } from './send-mail';
import { renderSoloInviteFollowUpMail, renderSoloInviteMail } from './templates';
import { unsubscribeUrl } from './unsubscribe';

// Sent one after another inside the maintenance cron (60 s limit, killed after that). No new
// mail starts after the budget, and one provider request takes at most 15 s; what is left waits
// for the next day, which the 48 h windows still cover.
const RUN_LIMIT = 50;
const SEND_BUDGET_MS = 30_000;

export interface SoloInviteRun {
	candidates: number;
	sent: number;
	/** No confirmed address, the mail already went out, or there is no link to send. */
	skipped: number;
	failed: number;
	/** Left for the next run: the time budget ran out or the provider asked to wait. */
	deferred: number;
}

/** The first reminder (24 to 72 h after creation) and the second, last one (72 to 120 h). */
const STAGES = {
	first: { kind: 'solo_invite', fromHours: 24, toHours: 72 },
	followUp: { kind: 'solo_invite_followup', fromHours: 72, toHours: 120 },
} as const;
type Stage = (typeof STAGES)[keyof typeof STAGES];

type Candidate = Awaited<ReturnType<typeof findCandidates>>[number];

/**
 * WGs created in the stage's window that still have fewer than two active members, with their
 * active admin (the creator, unless the admin role moved on). The upper bound keeps older WGs out
 * when the job first runs; WGs whose mail of this stage went out, admins who opted out and
 * accounts being deleted are left out.
 */
function findCandidates(stage: Stage, limit: number) {
	return db
		.select({
			wgId: wgs.id,
			wgName: wgs.name,
			shareCode: wgs.shareCode,
			memberId: wgMembers.id,
			memberName: wgMembers.name,
			authUserId: sql<string>`${wgMembers.authUserId}`,
			locale: wgMembers.locale,
		})
		.from(wgs)
		.innerJoin(
			wgMembers,
			and(
				eq(wgMembers.wgId, wgs.id),
				eq(wgMembers.role, 'admin'),
				isNull(wgMembers.deactivatedAt),
				isNotNull(wgMembers.authUserId),
				eq(wgMembers.notifyOnboardingEmail, true),
			),
		)
		.where(
			and(
				sql`${wgs.createdAt} <= now() - make_interval(hours => ${stage.fromHours})`,
				sql`${wgs.createdAt} > now() - make_interval(hours => ${stage.toHours})`,
				sql`(select count(*) from wg_members m where m.wg_id = ${wgs.id} and m.deactivated_at is null) < 2`,
				sql`not exists (select 1 from mail_log l where l.dedupe_key = ${`${stage.kind}:`} || ${wgs.id}::text and l.status = 'sent')`,
				sql`not exists (select 1 from account_deletions d where d.auth_user_id = ${wgMembers.authUserId})`,
			),
		)
		.orderBy(wgs.createdAt)
		.limit(limit);
}

export const findSoloInviteCandidates = (limit = RUN_LIMIT) => findCandidates(STAGES.first, limit);
export const findSoloInviteFollowUpCandidates = (limit = RUN_LIMIT) =>
	findCandidates(STAGES.followUp, limit);

type Render = (
	row: Candidate,
	unsubscribe: string,
	locale: Locale,
) => Promise<RenderedMail | null> | RenderedMail | null;

async function sendStage(stage: Stage, render: Render, budgetMs: number): Promise<SoloInviteRun> {
	const deadline = Date.now() + budgetMs;
	const candidates = await findCandidates(stage, RUN_LIMIT);
	const run: SoloInviteRun = {
		candidates: candidates.length,
		sent: 0,
		skipped: 0,
		failed: 0,
		deferred: 0,
	};
	if (candidates.length === 0) return run;
	const { emails } = await loadConfirmedEmails(candidates.map((row) => row.authUserId));
	for (const [index, row] of candidates.entries()) {
		if (Date.now() > deadline) {
			run.deferred += candidates.length - index;
			break;
		}
		const to = emails.get(row.authUserId);
		if (!to) {
			run.skipped++;
			continue;
		}
		const unsubscribe = unsubscribeUrl(row.memberId, 'onboarding');
		const mail = await render(row, unsubscribe, resolveLocale({ cookie: row.locale }));
		if (!mail) {
			run.skipped++;
			continue;
		}
		const result = await sendMailSafely({
			kind: stage.kind,
			dedupeKey: `${stage.kind}:${row.wgId}`,
			to,
			wgId: row.wgId,
			memberId: row.memberId,
			unsubscribeUrl: unsubscribe,
			mail,
		});
		if (result === 'sent' || result === 'unconfirmed') run.sent++;
		else if (result === 'duplicate') run.skipped++;
		else if (result === 'deferred') {
			// Quota reached: the next mails would be deferred as well.
			run.deferred += candidates.length - index;
			break;
		} else run.failed++;
	}
	return run;
}

/** Sends the first invitation reminder per still-alone WG (dedupe key `solo_invite:<wgId>`). */
export function sendSoloInviteMails(budgetMs = SEND_BUDGET_MS): Promise<SoloInviteRun> {
	return sendStage(
		STAGES.first,
		(row, unsubscribe, locale) =>
			renderSoloInviteMail({
				wgName: row.wgName,
				shareCode: row.shareCode,
				unsubscribeUrl: unsubscribe,
				locale,
			}),
		budgetMs,
	);
}

/**
 * Sends the second and last reminder (dedupe key `solo_invite_followup:<wgId>`) with a working
 * invite link: the WG's newest one, or a fresh one once that is dead. No mail without a link
 * (the WG gained a member meanwhile or holds the maximum of active invitations).
 */
export function sendSoloInviteFollowUpMails(budgetMs = SEND_BUDGET_MS): Promise<SoloInviteRun> {
	return sendStage(
		STAGES.followUp,
		async (row, unsubscribe, locale) => {
			const result = await currentSoloInvite(row.wgId, row.memberId);
			if (result.status !== 'ok') return null;
			if (result.fresh) {
				await recordAuditEvent({
					wgId: row.wgId,
					memberId: row.memberId,
					eventType: 'wg.invite_created',
					entityType: 'wg',
					entityId: row.wgId,
					actorName: row.memberName,
					metadata: { inviteId: result.invite.id },
				});
			}
			const daysLeft = Math.ceil((result.invite.expiresAt.getTime() - Date.now()) / MS_PER_DAY);
			return renderSoloInviteFollowUpMail({
				wgName: row.wgName,
				shareCode: row.shareCode,
				inviteUrl: `${APP_ORIGIN}${invitePath(result.invite.token)}`,
				inviteDays: Math.max(1, daysLeft),
				unsubscribeUrl: unsubscribe,
				locale,
			});
		},
		budgetMs,
	);
}

/** Both reminder stages, one after the other within one time budget. */
export async function sendSoloInviteReminders(budgetMs = SEND_BUDGET_MS) {
	const deadline = Date.now() + budgetMs;
	const first = await sendSoloInviteMails(budgetMs);
	const followUp = await sendSoloInviteFollowUpMails(deadline - Date.now());
	return { ...first, followUp };
}
