import { and, asc, eq, gte, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';
import { type NextRequest, NextResponse } from 'next/server';
import {
	choreCompletions,
	chores,
	db,
	idempotencyResponses,
	memberAbsences,
	pushSubscriptions,
	wgMembers,
	wgs,
} from '@/core/db';
import { flatTimeZones, isReminderTime } from '@/core/db/flat-time-zones';
import { requireCronSecret } from '@/core/infra/cron-auth';
import { captureException, withCronLogging } from '@/core/infra/observability';
import { dispatchNotification } from '@/core/notifications/notification-dispatch';
import {
	endOfDay,
	nextDayStart,
	prevDayStart,
	startOfDay,
	wallMinutes,
} from '@/core/utils/flat-day';
import { MS_PER_DAY, MS_PER_HOUR } from '@/core/utils/time';
import { DISPATCH_BATCH_SIZE } from '@/features/events/event-reminder-dispatch';

// Minimum gap between reminders for one chore. Each flat is reminded once a day, within
// eight hours; 12 h keeps a manual replay, retry or clock drift from firing twice on the same day.
// Not longer: where the clocks go forward, two days' runs can lie 16 h apart.
const REMINDER_THROTTLE_MS = 12 * 60 * 60 * 1000;
/** The time between two runs of the cron, see `isReminderTime`. */
const RUN_INTERVAL_MS = 8 * MS_PER_HOUR;
const REMINDER_CLAIM_SCOPE = 'chore-reminders';
// Per-run cap; throttled chores are excluded in SQL, so a larger backlog is
// drained by the following runs instead of being loaded in one go.
const REMINDER_CANDIDATE_LIMIT = 500;
const UNASSIGNED_CANDIDATE_LIMIT = 100;

interface DueChore {
	id: string;
	title: string;
	nextDueAt: Date;
	assignedMemberId: string | null;
	wgId: string;
	wgName: string;
	shareCode: string;
}

/** The chores of one member (or the unassigned ones of one WG) that are reminded in one push. */
interface ReminderBundle {
	wg: { id: string; name: string; shareCode: string };
	assignedMemberId: string | null;
	chores: DueChore[];
}

/** `isQuietHoursActive` in SQL. */
function quietAt(hour: number) {
	const { quietStartHour: start, quietEndHour: end } = wgMembers;
	return sql`${start} <> ${end} and case when ${start} < ${end}
		then ${hour} >= ${start} and ${hour} < ${end}
		else ${hour} >= ${start} or ${hour} < ${end} end`;
}

function bundleByRecipient(chores: DueChore[]): ReminderBundle[] {
	const bundles = new Map<string, ReminderBundle>();
	for (const chore of chores) {
		const key = `${chore.wgId}:${chore.assignedMemberId ?? ''}`;
		const bundle = bundles.get(key) ?? {
			wg: { id: chore.wgId, name: chore.wgName, shareCode: chore.shareCode },
			assignedMemberId: chore.assignedMemberId,
			chores: [],
		};
		bundle.chores.push(chore);
		bundles.set(key, bundle);
	}
	return [...bundles.values()];
}

function reminderClaimKey(choreId: string, startOfDay: Date): string {
	return `${choreId}:${startOfDay.toISOString()}`;
}

async function claimReminderDispatch(
	choreId: string,
	startOfDay: Date,
	now: Date,
): Promise<string | null> {
	const key = reminderClaimKey(choreId, startOfDay);
	const inserted = await db
		.insert(idempotencyResponses)
		.values({
			scope: REMINDER_CLAIM_SCOPE,
			key,
			responseBody: { choreId, reminderDay: startOfDay.toISOString() },
			expiresAt: new Date(now.getTime() + REMINDER_THROTTLE_MS),
		})
		.onConflictDoNothing()
		.returning({ key: idempotencyResponses.key });

	return inserted.length > 0 ? key : null;
}

async function releaseReminderDispatchClaim(key: string): Promise<void> {
	await db
		.delete(idempotencyResponses)
		.where(
			and(eq(idempotencyResponses.scope, REMINDER_CLAIM_SCOPE), eq(idempotencyResponses.key, key)),
		);
}

async function dispatchBundle(
	bundle: ReminderBundle,
	chores: DueChore[],
): Promise<{ sent: number; failures: unknown[] }> {
	const [first] = chores;
	if (!first) return { sent: 0, failures: [] };
	const unassigned = bundle.assignedMemberId ? {} : { unassigned: true };
	try {
		return await dispatchNotification({
			wg: bundle.wg,
			event: 'chore.due',
			payload:
				chores.length === 1
					? {
							...unassigned,
							title: first.title,
							choreId: first.id,
							nextDueAt: first.nextDueAt.toISOString(),
						}
					: { ...unassigned, titles: chores.map((chore) => chore.title) },
			...(bundle.assignedMemberId ? { targetMemberIds: [bundle.assignedMemberId] } : {}),
			// A bundle replaces the one still on the device and alerts again.
			...(chores.length > 1
				? { tag: `chores:${bundle.wg.id}${bundle.assignedMemberId ? '' : ':unassigned'}` }
				: {}),
		});
	} catch (err) {
		captureException(err, { cronJob: 'chore-reminders' });
		return { sent: 0, failures: [err] };
	}
}

export const GET = withCronLogging(
	'chore-reminders',
	async (req: NextRequest): Promise<NextResponse> => {
		const denied = requireCronSecret(req);
		if (denied) return denied;

		const now = new Date();
		let sent = 0;
		let failed = 0;
		for (const zone of await flatTimeZones()) {
			const missedRun = new Date(now.getTime() - RUN_INTERVAL_MS);
			const isDay = isReminderTime(zone, now);
			// The run after the one by day is for those whose quiet hours it met.
			if (!isDay && !isReminderTime(zone, missedRun)) continue;
			const result = await remindFlatsIn(zone, now, isDay ? null : missedRun);
			sent += result.sent;
			failed += result.failed;
		}

		// A 503 keeps a failed dispatch visible in the cron log instead of reporting success.
		return NextResponse.json(
			{ ok: failed === 0, sent, ...(failed > 0 ? { failed } : {}) },
			{ status: failed === 0 ? 200 : 503 },
		);
	},
);

/** With `missedRun` only assignees whose quiet hours kept that run from them are reminded. */
async function remindFlatsIn(
	zone: string,
	now: Date,
	missedRun: Date | null,
): Promise<{ sent: number; failed: number }> {
	// "Today" by the clock of the flats, not the UTC day the server runs in; otherwise chores
	// due "today" and completions since midnight are judged against a shifted day.
	const todayStart = startOfDay(now, zone);
	const todayEnd = endOfDay(now, zone);
	// Members who chose the day-before heads-up also see chores due tomorrow.
	const endOfTomorrow = endOfDay(nextDayStart(todayStart, zone), zone);
	const throttleCutoff = new Date(now.getTime() - REMINDER_THROTTLE_MS);
	// A chore is reminded on its due day and the day after (and the day before, if the assignee
	// asked for it), once more a week after the due day, then the push stays silent; it remains
	// in "For you" and in the plan. This also bounds the candidate queries.
	const lookbackStart = prevDayStart(todayStart, zone);
	// Noon keeps whole-day steps on the intended day across a DST change.
	const daysAgo = (days: number) =>
		new Date(todayStart.getTime() - days * MS_PER_DAY + 12 * MS_PER_HOUR);
	// Day 7, or day 8 when that run could not deliver. A reminder stamped five days or more
	// after the due date was this follow-up, so it goes out once.
	const weekOverdue = and(
		gte(chores.nextDueAt, startOfDay(daysAgo(8), zone)),
		lte(chores.nextDueAt, endOfDay(daysAgo(7), zone)),
		or(
			isNull(chores.lastReminderAt),
			sql`${chores.lastReminderAt} < ${chores.nextDueAt} + interval '5 days'`,
		),
	);

	const due = await db
		.select({
			id: chores.id,
			title: chores.title,
			nextDueAt: chores.nextDueAt,
			assignedMemberId: chores.assignedMemberId,
			wgId: wgs.id,
			wgName: wgs.name,
			shareCode: wgs.shareCode,
		})
		.from(chores)
		.innerJoin(wgs, eq(chores.wgId, wgs.id))
		.innerJoin(wgMembers, eq(chores.assignedMemberId, wgMembers.id))
		.where(
			and(
				eq(wgs.timeZone, zone),
				or(
					lte(chores.nextDueAt, todayEnd),
					and(gte(wgMembers.choreReminderLeadDays, 1), lte(chores.nextDueAt, endOfTomorrow)),
				),
				// An absence skips the chore on every run while it lasts, so the lookback
				// also reaches back to the end of the assignee's last absence.
				or(
					gte(chores.nextDueAt, lookbackStart),
					weekOverdue,
					sql`exists (select 1 from ${memberAbsences} a where a.member_id = ${chores.assignedMemberId} and a.start_date <= ${todayEnd} and a.end_date >= ${lookbackStart})`,
				),
				isNotNull(chores.assignedMemberId),
				or(isNull(chores.lastReminderAt), lte(chores.lastReminderAt, throttleCutoff)),
				// Moved-out assignees are skipped entirely; the rotation
				// handles reassignment, this only guards stale reminders.
				isNull(wgMembers.deactivatedAt),
				// Only chores that can actually be delivered are candidates: an
				// assignee without push (opt-out, chores muted, no subscription)
				// never gets lastReminderAt stamped and would otherwise occupy
				// the NULLS FIRST front of the capped window forever. Mirrors
				// the eligibility checks in dispatchNotification.
				eq(wgMembers.pushOptIn, true),
				eq(wgMembers.notifyChores, true),
				...(missedRun ? [quietAt(Math.floor(wallMinutes(missedRun, zone) / 60))] : []),
				sql`exists (select 1 from ${pushSubscriptions} where ${pushSubscriptions.memberId} = ${wgMembers.id})`,
				// Absent assignees keep the chore (the rotation only moves it on
				// completion) but get no push; the plan flags it for housemates.
				sql`not exists (select 1 from ${memberAbsences} where ${memberAbsences.memberId} = ${chores.assignedMemberId} and ${memberAbsences.startDate} <= ${todayEnd} and ${memberAbsences.endDate} >= ${todayStart})`,
			),
		)
		// Rotate the capped window across daily runs: never-reminded chores
		// first, then the ones reminded longest ago, so a backlog above the
		// cap cannot keep the same oldest rows in front forever.
		.orderBy(sql`${chores.lastReminderAt} asc nulls first`, asc(chores.nextDueAt), asc(chores.id))
		.limit(REMINDER_CANDIDATE_LIMIT);

	// Nobody is answerable for these, so they are announced to the whole WG, on the same days as
	// assigned chores.
	const unassigned = await db
		.select({
			id: chores.id,
			title: chores.title,
			nextDueAt: chores.nextDueAt,
			assignedMemberId: chores.assignedMemberId,
			wgId: wgs.id,
			wgName: wgs.name,
			shareCode: wgs.shareCode,
		})
		.from(chores)
		.innerJoin(wgs, eq(chores.wgId, wgs.id))
		.where(
			and(
				eq(wgs.timeZone, zone),
				or(gte(chores.nextDueAt, lookbackStart), weekOverdue),
				lte(chores.nextDueAt, todayEnd),
				isNull(chores.assignedMemberId),
				or(isNull(chores.lastReminderAt), lte(chores.lastReminderAt, throttleCutoff)),
				// Only chores somebody can be told about, as in the assigned query; otherwise
				// undeliverable ones keep the front of the capped window forever.
				sql`exists (select 1 from ${wgMembers} wm where wm.wg_id = ${chores.wgId}
						and wm.deactivated_at is null and wm.push_opt_in and wm.notify_chores
						and exists (select 1 from ${pushSubscriptions} where ${pushSubscriptions.memberId} = wm.id))`,
			),
		)
		.orderBy(sql`${chores.lastReminderAt} asc nulls first`, asc(chores.nextDueAt), asc(chores.id))
		.limit(missedRun ? 0 : UNASSIGNED_CANDIDATE_LIMIT);
	due.push(...unassigned);

	if (due.length === 0) return { sent: 0, failed: 0 };

	const completions = await db
		.select({ choreId: choreCompletions.choreId })
		.from(choreCompletions)
		.where(
			and(
				inArray(
					choreCompletions.choreId,
					due.map((item) => item.id),
				),
				gte(choreCompletions.completedAt, todayStart),
			),
		);
	const completedToday = new Set(completions.map((item) => item.choreId));
	const pending = due.filter((item) => !completedToday.has(item.id));

	// One push per recipient and day: a member's due chores (or a WG's unassigned ones) are
	// bundled. Claims stay per chore, so a replay or retry never reminds a chore twice.
	// Bundles are claimed and dispatched in fixed-size batches so a large backlog never
	// opens hundreds of concurrent DB claims and push requests at once.
	const bundles = bundleByRecipient(pending);
	const sentChoreIds: string[] = [];
	const failedClaimKeys: string[] = [];
	let failed = 0;
	for (let index = 0; index < bundles.length; index += DISPATCH_BATCH_SIZE) {
		await Promise.all(
			bundles.slice(index, index + DISPATCH_BATCH_SIZE).map(async (bundle) => {
				const claims = await Promise.all(
					bundle.chores.map(async (chore) => ({
						chore,
						claimKey: await claimReminderDispatch(chore.id, todayStart, now),
					})),
				);
				const claimed = claims.flatMap(({ chore, claimKey }) =>
					claimKey ? [{ chore, claimKey }] : [],
				);
				if (claimed.length === 0) return;
				const dispatched = await dispatchBundle(
					bundle,
					claimed.map(({ chore }) => chore),
				);
				// Only stamp chores whose dispatch actually delivered at least one
				// push; a fulfilled promise with sent: 0 (e.g. no VAPID keys) would
				// otherwise silently swallow the reminder until the throttle window
				// passes. Failed pushes release their claim and retry next run.
				if (dispatched.sent > 0) {
					sentChoreIds.push(...claimed.map(({ chore }) => chore.id));
				} else {
					failedClaimKeys.push(...claimed.map(({ claimKey }) => claimKey));
					if (dispatched.failures.length > 0) failed += 1;
				}
			}),
		);
	}

	await Promise.all(failedClaimKeys.map((key) => releaseReminderDispatchClaim(key)));
	if (sentChoreIds.length > 0) {
		await db.update(chores).set({ lastReminderAt: now }).where(inArray(chores.id, sentChoreIds));
	}

	return { sent: sentChoreIds.length, failed };
}
