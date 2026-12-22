import { parseAuditMetadata, type RenderContext } from '@/core/audit-messages';
import { serverRenderContext } from '@/core/i18n/render-context';
import type { MessageKey } from '@/shared/i18n/message';
import type { ActivityKind } from './activity';
import { auditActivitySentence } from './activity-audit';
import { ACTIVITY_LIMIT, type FeedActivityItem as ActivityItem } from './activity-types';
import {
	getDashboardActivityHref,
	getDashboardAuditHref,
	getDashboardAuditKind,
} from './dashboard-links';
import type { PrimaryRows, SecondaryRows } from './dashboard-queries';

const AUDIT_DEDUPE_WINDOW_MS = 60_000;

// Code points, not UTF-16 units: slicing mid-surrogate leaves a broken "�".
function clip(text: string, max: number): string {
	const chars = Array.from(text);
	return chars.length > max ? `${chars.slice(0, max).join('')}…` : text;
}

export type { ActivityItem };

function isDuplicateAuditActivity(
	rawByKey: Map<string, number>,
	kind: ActivityKind,
	entityId: string | null | undefined,
	timestampMs: number,
): boolean {
	if (!entityId) return false;
	const rawMs = rawByKey.get(`${kind}:${entityId}`);
	return rawMs !== undefined && Math.abs(timestampMs - rawMs) <= AUDIT_DEDUPE_WINDOW_MS;
}

export function buildPrimaryActivity(
	expenseRows: PrimaryRows['recentExpenses'],
	recentShopping: PrimaryRows['recentShopping'],
	announcementRows: PrimaryRows['announcementRows'],
	memberById: Map<string, { name: string }>,
	shareCode: string,
	ctx: RenderContext = serverRenderContext('de'),
): { activity: ActivityItem[]; rawActivityByKey: Map<string, number> } {
	const activity: ActivityItem[] = [];
	const rawActivityByKey = new Map<string, number>();
	for (const e of expenseRows.slice(0, ACTIVITY_LIMIT)) {
		activity.push({
			kind: 'expense',
			timestamp: e.occurredAt.toISOString(),
			memberId: e.paidByMemberId,
			memberName: memberById.get(e.paidByMemberId)?.name ?? '—',
			text: e.description,
			subject: e.description,
			amountCents: e.amountCents,
			currency: e.currency,
			href: getDashboardActivityHref(shareCode, 'expense', e.id),
		});
		rawActivityByKey.set(`expense:${e.id}`, new Date(e.occurredAt).getTime());
	}
	for (const s of recentShopping) {
		// A purchase belongs to the buyer, not to whoever added the item.
		const actorId = s.boughtAt ? (s.boughtByMemberId ?? s.addedByMemberId) : s.addedByMemberId;
		activity.push({
			kind: 'shopping',
			timestamp: (s.boughtAt ?? s.createdAt).toISOString(),
			memberId: actorId,
			memberName: memberById.get(actorId)?.name ?? '—',
			text: s.boughtAt
				? ctx.render({ key: 'audit.timeline.shoppingBought', values: { name: s.name } })
				: s.name,
			// Only a purchase is something the member did; an open item is on the list anyway.
			...(s.boughtAt ? { subject: s.name } : {}),
			href: getDashboardActivityHref(shareCode, 'shopping', s.id),
		});
		rawActivityByKey.set(`shopping:${s.id}`, (s.boughtAt ?? s.createdAt).getTime());
	}
	for (const a of announcementRows) {
		activity.push({
			kind: 'announcement',
			timestamp: a.createdAt.toISOString(),
			memberId: a.authorMemberId,
			memberName: memberById.get(a.authorMemberId)?.name ?? '—',
			text: clip(a.content, 80),
			subject: clip(a.content, 180),
			comments: a.comments,
			href: getDashboardActivityHref(shareCode, 'announcement', a.id),
		});
		rawActivityByKey.set(`announcement:${a.id}`, a.createdAt.getTime());
	}
	activity.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
	return { activity, rawActivityByKey };
}

export function appendSecondaryActivity(
	activity: ActivityItem[],
	rawActivityByKey: Map<string, number>,
	absenceRows: SecondaryRows['absenceRows'],
	recurringRows: SecondaryRows['recurringRows'],
	auditRows: SecondaryRows['auditRows'],
	memberById: Map<string, { name: string }>,
	shareCode: string,
	ctx: RenderContext = serverRenderContext('de'),
): void {
	const say = (key: MessageKey) => ctx.render({ key });
	// Rows are unordered (they also feed absentMembers), so pick the newest here.
	// Entry time, not start date: a future absence must not stick to the top.
	const newestAbsences = [...absenceRows]
		.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
		.slice(0, ACTIVITY_LIMIT);
	for (const absence of newestAbsences) {
		activity.push({
			kind: 'absence',
			timestamp: absence.createdAt.toISOString(),
			memberId: absence.memberId,
			memberName: memberById.get(absence.memberId)?.name ?? '—',
			text: say('audit.timeline.absenceEntered'),
			href: getDashboardActivityHref(shareCode, 'absence', absence.id),
		});
		rawActivityByKey.set(`absence:${absence.id}`, absence.createdAt.getTime());
	}
	const recurringTime = (r: SecondaryRows['recurringRows'][number]) =>
		(r.lastCreatedAt ?? r.createdAt).getTime();
	const newestRecurring = [...recurringRows]
		.sort((a, b) => recurringTime(b) - recurringTime(a))
		.slice(0, ACTIVITY_LIMIT);
	for (const recurring of newestRecurring) {
		const recurringTs = (recurring.lastCreatedAt ?? recurring.createdAt).getTime();
		activity.push({
			kind: 'recurring',
			timestamp: new Date(recurringTs).toISOString(),
			memberName: say('audit.timeline.system'),
			text: ctx.render({
				key: recurring.lastCreatedAt
					? 'audit.timeline.recurringFromTemplate'
					: 'audit.timeline.recurringCreated',
				values: { description: recurring.description },
			}),
			amountCents: recurring.amountCents,
			currency: 'EUR',
			href: getDashboardActivityHref(shareCode, 'recurring', recurring.id),
		});
		rawActivityByKey.set(`recurring:${recurring.id}`, recurringTs);
	}
	const undone = new Set<string>();
	for (const audit of auditRows) {
		const kind = getDashboardAuditKind(audit);
		if (isDuplicateAuditActivity(rawActivityByKey, kind, audit.entityId, audit.createdAt.getTime()))
			continue;
		const actorName = audit.memberId
			? (memberById.get(audit.memberId)?.name ?? '—')
			: say('audit.timeline.system');
		const { text, selfText } = auditActivitySentence(audit, actorName, ctx);
		// Newest first: an undo is met before the completion it takes back.
		if (audit.eventType === 'chore.completion_undone' && audit.entityId) undone.add(audit.entityId);
		const doneChore =
			audit.eventType === 'chore.completed' && !undone.delete(audit.entityId ?? '')
				? parseAuditMetadata(audit.metadataJson)?.title
				: undefined;
		const href = getDashboardAuditHref(shareCode, audit);
		activity.push({
			kind: doneChore ? 'chore' : kind,
			timestamp: audit.createdAt.toISOString(),
			memberId: audit.memberId ?? null,
			memberName: actorName,
			text,
			...(selfText ? { selfText } : {}),
			sentence: true,
			...(typeof doneChore === 'string' ? { subject: doneChore } : {}),
			...(href ? { href } : {}),
		});
	}
	activity.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}
