import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditEvent } from '@/core/audit';
import { db, expenseReminders, wgMembers } from '@/core/db';
import {
	type Prepared,
	responseCodec,
	type WriteOutcome,
	withIdempotentWrite,
} from '@/core/db/idempotent-write';
import { requireOwnerOrAdmin } from '@/core/guards/admin';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import {
	badRequest,
	conflict,
	forbidden,
	HTTP,
	rateLimitResponse,
	tooMany,
} from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { readIdempotencyKey, setReplayWarning } from '@/core/idempotency-store';
import { afterResponse } from '@/core/infra/after-response';
import { dispatchNotificationSafely } from '@/core/notifications/notification-dispatch';
import { checkRateLimit, reminderSendLimiter } from '@/core/rate-limit';
import { persistWarningOrDrop } from '@/core/replay-warning';
import { MS_PER_DAY } from '@/core/utils/time';
import { currencySchema } from '@/core/validators/currency';
import { buildSettlementSummary } from '@/features/expenses/debt-reduction';
import { computeOldestDebtAgeDays } from '@/features/expenses/debts';
import {
	canSendReminder,
	formatReminderMessage,
	REMINDER_COOLDOWN_HOURS,
} from '@/features/expenses/reminders';
import { loadExpensesWithSplits } from '@/features/expenses/server/expense-ledger';
import { loadCompletedExpensePayments } from '@/features/expenses/server/expense-payments';
import { sendReminderMail } from '@/features/expenses/server/reminder-mail';

const REMINDER_HISTORY_WINDOW_DAYS = 30;
const REMINDER_PAGE_LIMIT = 50;
type ReminderResponseWarning =
	| null
	| 'notification_delivery_failed'
	| 'notification_delivery_unknown';

const postSchema = z.object({
	debtorMemberId: z.string().uuid(),
	creditorMemberId: z.string().uuid(),
	currency: currencySchema.optional(),
	channel: z.enum(['push', 'inapp']).optional().default('push'),
});

export const GET = withWgRoute('reminders GET', async (req, { code }) => {
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wg = auth.wg;

	const cutoff = new Date(Date.now() - REMINDER_HISTORY_WINDOW_DAYS * MS_PER_DAY);
	const reminders = await db
		.select()
		.from(expenseReminders)
		.where(and(eq(expenseReminders.wgId, wg.id), gte(expenseReminders.sentAt, cutoff)))
		.orderBy(desc(expenseReminders.sentAt))
		.limit(REMINDER_PAGE_LIMIT);

	return NextResponse.json({ reminders });
});

const reminderCodec = responseCodec();

type MemberRow = {
	id: string;
	name: string;
	notifyReminders: boolean;
	pushOptIn: boolean;
	authUserId: string | null;
};
type ReminderContext =
	| { cooledDown: true }
	| { reminder: typeof expenseReminders.$inferSelect; input: ReminderInput };

interface ReminderInput {
	debtor: MemberRow;
	creditor: MemberRow;
	openExpenses: Awaited<ReturnType<typeof loadExpensesWithSplits>>;
	payments: Awaited<ReturnType<typeof loadCompletedExpensePayments>>;
	pair: { amountCents: number };
}

export const POST = withWgRoute('reminders POST', async (req, { code }) => {
	const parsed = await parseBody(req, postSchema, {
		fieldErrors: {
			debtorMemberId: 'member_ids_invalid',
			creditorMemberId: 'member_ids_invalid',
			currency: 'currency_invalid',
			channel: 'channel_invalid',
		},
	});
	if (!parsed.ok) return parsed.response;

	const { debtorMemberId, creditorMemberId, channel } = parsed.data;
	if (debtorMemberId === creditorMemberId) return badRequest('same_member');
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wg = auth.wg;
	const currency = parsed.data.currency ?? wg.currency;
	const denied = await requireOwnerOrAdmin(wg.id, auth.member, creditorMemberId, 'not_creditor');
	if (denied) return denied;

	// Replay comes first: a retry after the debt was paid must get the stored answer, not
	// "no_open_debt". Everything that can reject a fresh request runs in `prepare`.
	const prepare = async (): Promise<Prepared<ReminderInput, NextResponse>> => {
		const memberRows = await db
			.select({
				id: wgMembers.id,
				name: wgMembers.name,
				notifyReminders: wgMembers.notifyReminders,
				pushOptIn: wgMembers.pushOptIn,
				authUserId: wgMembers.authUserId,
				color: wgMembers.color,
				deactivatedAt: wgMembers.deactivatedAt,
			})
			.from(wgMembers)
			.where(eq(wgMembers.wgId, wg.id));
		const debtor = memberRows.find((row) => row.id === debtorMemberId);
		const creditor = memberRows.find((row) => row.id === creditorMemberId);
		if (!debtor || !creditor || debtor.deactivatedAt || creditor.deactivatedAt) {
			return { stop: badRequest('member_not_in_wg') };
		}

		if (!debtor.notifyReminders) {
			return { stop: forbidden('debtor_opted_out', 'debtor_opted_out') };
		}

		const rl = rateLimitResponse(
			await checkRateLimit(reminderSendLimiter, `reminder:${auth.member.memberId}`),
			'reminder_rate_limited',
			'reminder_rate_limited',
		);
		if (rl) return { stop: rl };

		const [openExpenses, payments] = await Promise.all([
			loadExpensesWithSplits(wg.id),
			loadCompletedExpensePayments(wg.id),
		]);
		// The payment every page shows, set off across the whole flat: only that one can be reminded
		// of, and the message names its amount.
		const debt = buildSettlementSummary(openExpenses, memberRows, payments).simplified.find(
			(open) =>
				open.fromId === debtorMemberId &&
				open.toId === creditorMemberId &&
				open.currency === currency,
		);
		if (!debt) return { stop: conflict('no_open_debt', 'no_open_debt') };
		return {
			input: { debtor, creditor, openExpenses, payments, pair: { amountCents: debt.cents } },
		};
	};

	const recentSince = new Date(Date.now() - REMINDER_COOLDOWN_HOURS * 60 * 60 * 1000);
	const scope = `reminder:${wg.id}:${auth.member.memberId}:${debtorMemberId}:${creditorMemberId}:${currency}:${channel}`;
	const key = readIdempotencyKey(req);
	const result = await withIdempotentWrite(
		{ scope, key, codec: reminderCodec, prepare },
		async (tx, input): Promise<WriteOutcome<unknown, ReminderContext>> => {
			const { debtor, creditor, openExpenses, payments, pair } = input;
			// Cooldown check and insert must be atomic: two parallel requests would both pass the
			// check and push twice. A transaction-scoped advisory lock per (wg, debtor, creditor)
			// serializes them.
			const lockKey = `${wg.id}:${debtorMemberId}:${creditorMemberId}`;
			await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${lockKey}))`);
			const recent = await tx
				.select({
					debtorMemberId: expenseReminders.debtorMemberId,
					creditorMemberId: expenseReminders.creditorMemberId,
					currency: expenseReminders.currency,
					sentAt: expenseReminders.sentAt,
				})
				.from(expenseReminders)
				.where(
					and(
						eq(expenseReminders.wgId, wg.id),
						eq(expenseReminders.debtorMemberId, debtorMemberId),
						eq(expenseReminders.creditorMemberId, creditorMemberId),
						eq(expenseReminders.currency, currency),
						gte(expenseReminders.sentAt, recentSince),
					),
				)
				.orderBy(desc(expenseReminders.sentAt))
				.limit(5);

			const history = recent.map((row) => ({
				debtorMemberId: row.debtorMemberId,
				creditorMemberId: row.creditorMemberId,
				currency: row.currency,
				sentAt: row.sentAt.toISOString(),
			}));
			const cooldown = canSendReminder(
				debtorMemberId,
				creditorMemberId,
				history,
				new Date(),
				currency,
			);
			if (!cooldown.allowed) {
				return { status: HTTP.TOO_MANY, body: null, context: { cooledDown: true } };
			}

			const oldestAge = computeOldestDebtAgeDays(
				debtorMemberId,
				creditorMemberId,
				openExpenses,
				new Date(),
				currency,
				payments,
			);
			const message = formatReminderMessage({
				debtorName: debtor.name,
				creditorName: creditor.name,
				amountCents: pair.amountCents,
				currency,
				oldestDebtAgeDays: oldestAge,
			});

			const [row] = await tx
				.insert(expenseReminders)
				.values({
					wgId: wg.id,
					debtorMemberId,
					creditorMemberId,
					amountCents: pair.amountCents,
					currency,
					sentByMemberId: auth.member.memberId,
					channel,
					message,
					oldestDebtAgeDays: oldestAge,
				})
				.returning();
			if (!row) {
				return { status: HTTP.TOO_MANY, body: null, context: { cooledDown: true } };
			}
			return {
				status: 200,
				body: { reminder: row, warning: null },
				context: { reminder: row, input },
			};
		},
	);
	if (result.kind === 'replayed') return NextResponse.json(result.body, { status: result.status });
	if (result.kind === 'stopped') return result.response;
	if (!result.context || 'cooledDown' in result.context) {
		return tooMany('reminder_cooldown', 'reminder_cooldown');
	}
	const { reminder: inserted, input } = result.context;
	const { debtor, creditor, pair } = input;
	await recordAuditEvent({
		wgId: wg.id,
		memberId: auth.member.memberId,
		eventType: 'expense.reminder.sent',
		entityType: 'expense_reminder',
		entityId: inserted.id,
		actorName: auth.member.name,
		metadata: {
			debtorName: debtor.name,
			creditorName: creditor.name,
			amountCents: pair.amountCents,
			currency,
			oldestDebtAgeDays: inserted.oldestDebtAgeDays,
			channel,
		},
	});

	const { sent, warning }: { sent: number; warning: ReminderResponseWarning } =
		await dispatchNotificationSafely({
			wg,
			event: 'expense.reminder',
			payload: {
				amountCents: pair.amountCents,
				currency,
				creditorName: creditor.name,
				debtorName: debtor.name,
				oldestDebtAgeDays: inserted.oldestDebtAgeDays,
			},
			targetMemberIds: [debtorMemberId],
		});
	// Without a delivered push the reminder would go unseen (no push, quiet hours, no live
	// subscription); the mail (E8) stands in. Push users who got the push get only that.
	if (channel === 'push' && sent === 0 && debtor.authUserId) {
		const debtorAuthUserId = debtor.authUserId;
		afterResponse(() =>
			sendReminderMail({
				reminderId: inserted.id,
				wg: { id: wg.id, name: wg.name, shareCode: wg.shareCode, timeZone: wg.timeZone },
				debtor: { id: debtor.id, authUserId: debtorAuthUserId },
				creditor: { id: creditor.id, name: creditor.name },
				amountCents: pair.amountCents,
				currency,
				oldestDebtAgeDays: inserted.oldestDebtAgeDays,
			}),
		);
	}
	if (key && warning !== null) {
		const target = {
			match: [{ path: ['body', 'reminder', 'id'], equals: inserted.id }],
			warningPath: ['body', 'warning'],
			replaces: [null],
		};
		const stored = await persistWarningOrDrop('[reminders POST]', warning, (w) =>
			setReplayWarning(scope, key, target, w),
		);
		return NextResponse.json({ reminder: inserted, warning: stored });
	}

	return NextResponse.json({ reminder: inserted, warning });
});
